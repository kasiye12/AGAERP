"use server";

import { prisma } from "@/lib/prisma";
import { getCompanySettings } from "@/lib/companySettings";
import { revalidatePath } from "next/cache";
import {
  calculatePaymentVoucherFinancials,
  generatePaymentVoucherNumber,
  generateWithholdingReceiptNumber,
} from "@/lib/statutoryPayables";
import { requireModulePermission } from "@/lib/permissions";
import { requireProjectTaskAccess } from "@/lib/projectAccess";
import { startWorkflowForEntity, executeWorkflowAction } from "@/lib/workflowEngine";
import {
  validateFormData,
  CreatePaymentVoucherSchema,
  UpdatePaymentVoucherSchema,
  AuditPaymentVoucherSchema,
  ApprovePaymentVoucherSchema,
  DisbursePaymentVoucherSchema,
  MarkWithholdingRemittedSchema,
  DeletePaymentVoucherSchema,
  CreateThreeWayMatchVoucherSchema,
  CreateSubcontractorIpcVoucherSchema,
} from "@/lib/validation";

function safeRevalidate(path: string) {
  try {
    revalidatePath(path);
  } catch (err) {
    console.warn(`[SafeRevalidate] Skipping revalidation for ${path}:`, err);
  }
}

export async function createPaymentVoucher(formData: FormData) {
  try {
    const auth = await requireModulePermission(undefined, "FINANCE", "CREATE");
    if (!auth.allowed) {
      return { success: false, error: auth.message || "Unauthorized to create payment vouchers." };
    }

    const validation = validateFormData(CreatePaymentVoucherSchema, formData);
    if (!validation.success) {
      return { success: false, error: validation.error };
    }
    const {
      payeeType,
      payeeName,
      payeeNameAmharic,
      payeeTin,
      payeeVatNo,
      bankName,
      bankAccountNo,
      paymentMethod,
      checkOrReferenceNo,
      projectId,
      supplierId,
      subContractorId,
      purchaseOrderId,
      equipmentPaymentCertificateId,
      invoiceRef,
      poNumber,
      ipcNumber,
      description,
      category,
      grossAmount,
      applyVat,
      hasExemptionCert,
      retentionRate,
      advanceRecovery,
      otherDeductions,
      voucherDate: voucherDateStr,
      voucherDateEth,
      preparedBy,
      remarks,
    } = validation.data;

    let resolvedProjectId: string | null | undefined = projectId;
    if (!resolvedProjectId && purchaseOrderId) {
      const po = await prisma.purchaseOrder.findUnique({
        where: { id: purchaseOrderId },
        select: { projectId: true },
      });
      resolvedProjectId = po?.projectId || null;
    }
    if (!resolvedProjectId && subContractorId) {
      const sub = await prisma.subContractor.findUnique({
        where: { id: subContractorId },
        select: { projectId: true },
      });
      resolvedProjectId = sub?.projectId || null;
    }
    if (auth.userId && resolvedProjectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId, resolvedProjectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message };
      }
    }

    const voucherDate = voucherDateStr ? new Date(voucherDateStr) : new Date();

    // Financial breakdown computation
    const calc = calculatePaymentVoucherFinancials({
      grossAmount,
      category,
      applyVat,
      payeeTin,
      hasExemptionCert,
      retentionRate: retentionRate ?? undefined,
      advanceRecovery: advanceRecovery ?? undefined,
      otherDeductions: otherDeductions ?? undefined,
    });

    const totalVouchers = await prisma.paymentVoucher.count();
    const voucherNo = generatePaymentVoucherNumber(totalVouchers + 1);

    let whtReceiptNo: string | null = null;
    if (calc.whtAmount > 0) {
      const totalReceipts = await prisma.withholdingTaxReceipt.count();
      whtReceiptNo = generateWithholdingReceiptNumber(totalReceipts + 1);
    }

    const company = await getCompanySettings();

    const voucher = await prisma.paymentVoucher.create({
      data: {
        voucherNo,
        voucherDate,
        voucherDateEth: voucherDateEth || "12/04/2016 ዓ.ም",
        payeeType,
        payeeName,
        payeeNameAmharic,
        payeeTin,
        payeeVatNo,
        bankName,
        bankAccountNo,
        paymentMethod,
        checkOrReferenceNo,
        projectId: projectId || null,
        supplierId: supplierId || null,
        subContractorId: subContractorId || null,
        purchaseOrderId: purchaseOrderId || null,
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
                  receiptDateEth: voucherDateEth || "12/04/2016 ዓ.ም",
                  withholdingAgentName: company.companyNameEn,
                  withholdingAgentTin: company.tinNumber,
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
                  certifiedBy: preparedBy || "Finance Officer",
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

    if (equipmentPaymentCertificateId) {
      await prisma.equipmentPaymentCertificate.update({
        where: { id: equipmentPaymentCertificateId },
        data: { paymentVoucherId: voucher.id },
      });
      safeRevalidate("/equipment/rentals");
    }

    const paymentCertificateId = (validation.data as any).paymentCertificateId;
    if (paymentCertificateId) {
      await prisma.paymentCertificate.update({
        where: { id: paymentCertificateId },
        data: { paymentVoucherId: voucher.id, status: "APPROVED" },
      });
      safeRevalidate("/contracts/certificates");
      safeRevalidate(`/contracts/certificates/${paymentCertificateId}`);
    } else if (ipcNumber && subContractorId) {
      const matchingIpc = await prisma.paymentCertificate.findFirst({
        where: { certificateNo: ipcNumber, subContractorId, paymentVoucherId: null },
      });
      if (matchingIpc) {
        await prisma.paymentCertificate.update({
          where: { id: matchingIpc.id },
          data: { paymentVoucherId: voucher.id, status: "APPROVED" },
        });
        safeRevalidate("/contracts/certificates");
        safeRevalidate(`/contracts/certificates/${matchingIpc.id}`);
      }
    }

    await startWorkflowForEntity({
      entityType: "PaymentVoucher",
      entityId: voucher.id,
      entityRef: voucher.voucherNo,
      entityTitle: `${voucher.voucherNo} - ${voucher.payeeName}`,
      amount: Number(voucher.netPayable),
      projectId: voucher.projectId,
      department: "Finance & Accounts",
      documentCategory: voucher.category,
      submittedByName: voucher.preparedBy,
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
    const auth = await requireModulePermission(undefined, "FINANCE", "UPDATE");
    if (!auth.allowed) {
      return { success: false, error: auth.message || "Unauthorized to audit payment vouchers." };
    }

    const validation = validateFormData(AuditPaymentVoucherSchema, formData);
    if (!validation.success) {
      return { success: false, error: validation.error };
    }
    const { voucherId, auditedBy, auditRemarks } = validation.data;

    const voucher = await prisma.paymentVoucher.findUnique({
      where: { id: voucherId },
    });

    if (!voucher) {
      return { success: false, error: "Payment voucher not found." };
    }

    if (auth.userId && voucher.projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId, voucher.projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message };
      }
    }

    const wfRes = await executeWorkflowAction({
      entityType: "PaymentVoucher",
      entityId: voucherId,
      action: "APPROVE",
      comments: auditRemarks || "Audited via Accounts Payable",
    });

    if (!wfRes.success) {
      return { success: false, error: wfRes.message || "Workflow audit step authorization failed." };
    }

    if (auditRemarks || auditedBy) {
      await prisma.paymentVoucher.update({
        where: { id: voucherId },
        data: {
          ...(auditedBy ? { auditedBy } : {}),
          ...(auditRemarks
            ? {
                remarks: `${voucher.remarks ? voucher.remarks + " | " : ""}Audit: ${auditRemarks}`,
              }
            : {}),
        },
      });
    }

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
    const auth = await requireModulePermission(undefined, "FINANCE", "APPROVE");
    if (!auth.allowed) {
      return { success: false, error: auth.message || "Unauthorized to approve payment vouchers." };
    }

    const validation = validateFormData(ApprovePaymentVoucherSchema, formData);
    if (!validation.success) {
      return { success: false, error: validation.error };
    }
    const { voucherId, approvedBy } = validation.data;

    const voucher = await prisma.paymentVoucher.findUnique({
      where: { id: voucherId },
    });

    if (!voucher) {
      return { success: false, error: "Payment voucher not found." };
    }

    if (auth.userId && voucher.projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId, voucher.projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message };
      }
    }

    const wfRes = await executeWorkflowAction({
      entityType: "PaymentVoucher",
      entityId: voucherId,
      action: "APPROVE",
      comments: "Approved via Accounts Payable",
    });

    if (!wfRes.success) {
      return { success: false, error: wfRes.message || "Workflow approval step authorization failed." };
    }

    if (approvedBy && wfRes.completed) {
      await prisma.paymentVoucher.update({
        where: { id: voucherId },
        data: { approvedBy },
      });
    }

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
    const auth = await requireModulePermission(undefined, "FINANCE", "APPROVE");
    if (!auth.allowed) {
      return { success: false, error: auth.message || "Unauthorized to disburse payment vouchers." };
    }

    const validation = validateFormData(DisbursePaymentVoucherSchema, formData);
    if (!validation.success) {
      return { success: false, error: validation.error };
    }
    const { voucherId, disbursedBy, paymentMethod, checkOrReferenceNo, postGeneralLedger: postGl } = validation.data;

    const voucher = await prisma.paymentVoucher.findUnique({
      where: { id: voucherId },
      include: { project: true },
    });

    if (!voucher) {
      return { success: false, error: "Payment voucher not found." };
    }

    if (auth.userId && voucher.projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId, voucher.projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message };
      }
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

      const otherDeductions = Number(voucher.otherDeductions);
      const isEquipmentRental = voucher.category === "EQUIPMENT_RENTAL";
      const costCode = isEquipmentRental ? "5200" : "5000";
      const costName = isEquipmentRental
        ? "Heavy Plant & Equipment Commercial Rental Charges"
        : "Direct Construction Materials & Subcontract Cost";

      // Ensure standard Chart of Accounts exist
      await Promise.all([
        prisma.account.upsert({
          where: { accountCode: costCode },
          update: {},
          create: {
            accountCode: costCode,
            accountName: costName,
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
          where: { accountCode: "1300" },
          update: {},
          create: {
            accountCode: "1300",
            accountName: "Advance Payments to Suppliers, Lessors & Subcontractors",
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
          where: { accountCode: "5050" },
          update: {},
          create: {
            accountCode: "5050",
            accountName: "Site Operational Contra-Charges & Fuel Deductions",
            type: "EXPENSE",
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
        prisma.account.upsert({
          where: { accountCode: "1010" },
          update: {},
          create: {
            accountCode: "1010",
            accountName: "Cash on Hand / Main Cash Float",
            type: "ASSET",
          },
        }),
      ]);

      const costAccount = await prisma.account.findUnique({ where: { accountCode: costCode } });
      const vatAccount = await prisma.account.findUnique({ where: { accountCode: "1150" } });
      const advanceAccount = await prisma.account.findUnique({ where: { accountCode: "1300" } });
      const whtAccount = await prisma.account.findUnique({ where: { accountCode: "2120" } });
      const retentionAccount = await prisma.account.findUnique({ where: { accountCode: "2130" } });
      const contraAccount = await prisma.account.findUnique({ where: { accountCode: "5050" } });
      const bankAccount = await prisma.account.findUnique({ where: { accountCode: "1000" } });
      const cashAccount = await prisma.account.findUnique({ where: { accountCode: "1010" } });

      glJournalRef = `JV-${voucher.voucherNo}`;

      // Clean existing idempotency
      await prisma.transaction.deleteMany({
        where: { reference: glJournalRef },
      });

      const journalTransactions: any[] = [];

      // DR: Direct Cost / Equipment Rental (Gross Amount)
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

      // CR: Advance Payment Amortization
      if (advanceAccount && advance > 0) {
        journalTransactions.push(
          prisma.transaction.create({
            data: {
              accountId: advanceAccount.id,
              projectId: voucher.projectId || undefined,
              transactionDate: disbursedAt,
              type: "CREDIT",
              amount: advance,
              description: `Advance Recovery on ${voucher.voucherNo} (${voucher.payeeName})`,
              reference: glJournalRef,
            },
          })
        );
      }

      // CR: Operational Contra-Charges & Site Fuel Deductions
      if (contraAccount && otherDeductions > 0) {
        journalTransactions.push(
          prisma.transaction.create({
            data: {
              accountId: contraAccount.id,
              projectId: voucher.projectId || undefined,
              transactionDate: disbursedAt,
              type: "CREDIT",
              amount: otherDeductions,
              description: `Operational Contra-Charges/Fuel Deductions on ${voucher.voucherNo}`,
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

      // CR: Disbursement based on payment method (GL 1010 Cash / GL 1000 Bank)
      const creditAccount = paymentMethod === "CASH" ? cashAccount : bankAccount;
      if (creditAccount && netPayable > 0) {
        journalTransactions.push(
          prisma.transaction.create({
            data: {
              accountId: creditAccount.id,
              projectId: voucher.projectId || undefined,
              transactionDate: disbursedAt,
              type: "CREDIT",
              amount: netPayable,
              description: `${paymentMethod === "CASH" ? "Cash" : paymentMethod === "CHECK" ? "Cheque" : "Bank Transfer"} Payment for ${voucher.voucherNo} (${voucher.payeeName})`,
              reference: glJournalRef,
            },
          })
        );
      }

      if (journalTransactions.length > 0) {
        await prisma.$transaction(journalTransactions);
      }
    }

    // Determine resolved reference number automatically if missing
    let resolvedRef = (checkOrReferenceNo || "").trim();
    if (!resolvedRef) {
      if (paymentMethod === "CASH") {
        resolvedRef = voucher.checkOrReferenceNo || `CPV-${voucher.voucherNo.replace(/^PV-/, "")}`;
      } else if (paymentMethod === "BANK_TRANSFER") {
        resolvedRef = voucher.checkOrReferenceNo || `FT-${voucher.voucherNo.replace(/^PV-/, "")}`;
      } else if (paymentMethod === "CHECK") {
        resolvedRef = voucher.checkOrReferenceNo || "";
        if (!resolvedRef) {
          const availCheck = await prisma.bankCheck.findFirst({
            where: { status: "AVAILABLE" },
            orderBy: { checkNumber: "asc" },
          });
          if (availCheck) resolvedRef = availCheck.checkNumber;
        }
      }
    }

    // Automatically link or register BankCheck if paid by Cheque
    if (paymentMethod === "CHECK" && (resolvedRef || voucher.checkOrReferenceNo)) {
      const chkNum = (resolvedRef || voucher.checkOrReferenceNo)!.trim();
      try {
        const defaultBank = await prisma.bankAccount.findFirst({
          where: { status: "ACTIVE" },
        });
        if (defaultBank) {
          const existingChk = await prisma.bankCheck.findFirst({
            where: {
              bankAccountId: defaultBank.id,
              checkNumber: chkNum,
            },
          });
          if (existingChk) {
            await prisma.bankCheck.update({
              where: { id: existingChk.id },
              data: {
                paymentVoucherId: voucher.id,
                voucherNo: voucher.voucherNo,
                payeeName: voucher.payeeName,
                payeeNameAmharic: voucher.payeeNameAmharic || existingChk.payeeNameAmharic,
                amount: voucher.netPayable,
                checkDate: disbursedAt,
                memo: `Payment Voucher ${voucher.voucherNo}: ${voucher.description.slice(0, 100)}`,
                status: existingChk.status === "AVAILABLE" ? "ISSUED" : existingChk.status,
              },
            });
          } else {
            await prisma.bankCheck.create({
              data: {
                bankAccountId: defaultBank.id,
                checkNumber: chkNum,
                paymentVoucherId: voucher.id,
                voucherNo: voucher.voucherNo,
                payeeName: voucher.payeeName,
                payeeNameAmharic: voucher.payeeNameAmharic,
                amount: voucher.netPayable,
                checkDate: disbursedAt,
                memo: `Payment Voucher ${voucher.voucherNo}: ${voucher.description.slice(0, 100)}`,
                status: "ISSUED",
              },
            });
          }
        }
      } catch (err) {
        console.warn("Could not auto-register BankCheck:", err);
      }
    }

    await prisma.paymentVoucher.update({
      where: { id: voucherId },
      data: {
        status: "DISBURSED",
        disbursedBy,
        disbursedAt,
        paymentMethod,
        checkOrReferenceNo: resolvedRef || voucher.checkOrReferenceNo,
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
          checkOrReferenceNo: resolvedRef,
        },
      },
    });

    // Mark any linked Equipment Payment Certificates as PAID
    await prisma.equipmentPaymentCertificate.updateMany({
      where: { paymentVoucherId: voucherId },
      data: { status: "PAID" },
    });

    // Mark any linked Subcontractor Payment Certificates as PAID
    await prisma.paymentCertificate.updateMany({
      where: { paymentVoucherId: voucherId },
      data: { status: "PAID" },
    });

    // Mark any linked Non-Inventory Payment Requisitions as DISBURSED / PAID
    await prisma.nonInventoryPayment.updateMany({
      where: {
        OR: [
          { paymentVoucherId: voucherId },
          { requestNo: voucher.voucherNo },
          { referenceNo: voucher.voucherNo },
        ],
      },
      data: {
        status: "DISBURSED",
        disbursedBy,
        disbursedAt,
        chequeNo: paymentMethod === "CHECK" ? (resolvedRef || voucher.checkOrReferenceNo) : undefined,
        referenceNo: resolvedRef || voucher.checkOrReferenceNo,
      },
    });

    // Mark any linked Employee Loan as ACTIVE / DISBURSED
    const loanMatch = voucher.description?.match(/LN-[A-Z0-9-]+/i) || voucher.voucherNo?.match(/LN-[A-Z0-9-]+/i);
    if (loanMatch) {
      await prisma.employeeLoan.updateMany({
        where: { loanNo: loanMatch[0] },
        data: {
          status: "ACTIVE",
          disbursedBy,
          disbursedAt,
          disbursementMode: paymentMethod,
          disbursementRef: resolvedRef || voucher.checkOrReferenceNo,
        },
      });
    }

    safeRevalidate("/finance/payables");
    safeRevalidate("/finance/checks");
    safeRevalidate("/finance/non-inventory");
    safeRevalidate("/finance/ledger");
    safeRevalidate("/finance/statements");
    safeRevalidate("/finance");
    safeRevalidate("/approvals");
    safeRevalidate("/equipment/rentals");
    safeRevalidate("/contracts/certificates");
    safeRevalidate("/hr/loans");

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
    const auth = await requireModulePermission(undefined, "FINANCE", "UPDATE");
    if (!auth.allowed) {
      return { success: false, error: auth.message || "Unauthorized to remit tax withholding." };
    }

    const validation = validateFormData(MarkWithholdingRemittedSchema, formData);
    if (!validation.success) {
      return { success: false, error: validation.error };
    }
    const { receiptId, morevBatchRef } = validation.data;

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
        morevBatchRef: morevBatchRef || "MoREV-MONTHLY-DECLARATION",
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "REMIT_WITHHOLDING_TAX",
        entity: "WithholdingTaxReceipt",
        entityId: receiptId,
        changes: { remittedToMoREV: true, morevBatchRef, updatedBy: auth.username },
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
    const auth = await requireModulePermission(undefined, "FINANCE", "DELETE");
    if (!auth.allowed) {
      return { success: false, error: auth.message || "Unauthorized to delete payment vouchers." };
    }

    const validation = validateFormData(DeletePaymentVoucherSchema, formData);
    if (!validation.success) {
      return { success: false, error: validation.error };
    }
    const { voucherId } = validation.data;

    const voucher = await prisma.paymentVoucher.findUnique({
      where: { id: voucherId },
    });

    if (!voucher) {
      return { success: false, error: "Voucher not found." };
    }

    if (auth.userId && voucher.projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId, voucher.projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message };
      }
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
        changes: { voucherNo: voucher.voucherNo, payeeName: voucher.payeeName, deletedBy: auth.username },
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

export async function updatePaymentVoucher(formData: FormData): Promise<{
  success: boolean;
  error?: string;
  message?: string;
}> {
  try {
    const auth = await requireModulePermission(undefined, "FINANCE", "UPDATE");
    if (!auth.allowed) {
      return { success: false, error: auth.message || "Unauthorized to update payment vouchers." };
    }

    const validation = validateFormData(UpdatePaymentVoucherSchema, formData);
    if (!validation.success) {
      return { success: false, error: validation.error };
    }

    const {
      voucherId,
      payeeType,
      payeeName,
      payeeNameAmharic,
      payeeTin,
      payeeVatNo,
      bankName,
      bankAccountNo,
      paymentMethod,
      checkOrReferenceNo,
      projectId,
      description,
      category,
      grossAmount,
      applyVat,
      hasExemptionCert,
      retentionRate,
      advanceRecovery,
      otherDeductions,
      voucherDate: voucherDateStr,
      remarks,
    } = validation.data;

    const voucher = await prisma.paymentVoucher.findUnique({
      where: { id: voucherId },
      include: { withholdingReceipt: true },
    });

    if (!voucher) {
      return { success: false, error: "Payment voucher not found." };
    }

    if (auth.userId && voucher.projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId, voucher.projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message };
      }
    }

    if (voucher.status !== "DRAFT") {
      return {
        success: false,
        error: `Cannot edit voucher ${voucher.voucherNo} because its status is ${voucher.status}. Only DRAFT vouchers may be amended.`,
      };
    }

    const voucherDate = voucherDateStr ? new Date(voucherDateStr) : voucher.voucherDate;

    // Recalculate financial breakdown
    const calc = calculatePaymentVoucherFinancials({
      grossAmount,
      category,
      applyVat,
      payeeTin,
      hasExemptionCert,
      retentionRate: retentionRate ?? undefined,
      advanceRecovery: advanceRecovery ?? undefined,
      otherDeductions: otherDeductions ?? undefined,
    });

    const company = await getCompanySettings();

    await prisma.$transaction(async (tx) => {
      // If WHT is now > 0 and previously didn't have receipt
      let whtReceiptNo = voucher.whtReceiptNo;
      if (calc.whtAmount > 0 && !whtReceiptNo) {
        const totalReceipts = await tx.withholdingTaxReceipt.count();
        whtReceiptNo = generateWithholdingReceiptNumber(totalReceipts + 1);

        await tx.withholdingTaxReceipt.create({
          data: {
            receiptNo: whtReceiptNo,
            receiptDate: voucherDate,
            receiptDateEth: voucher.voucherDateEth || "12/04/2016 ዓ.ም",
            paymentVoucherId: voucher.id,
            withholdingAgentName: company.companyNameEn,
            withholdingAgentTin: company.tinNumber,
            payeeName,
            payeeNameAmharic: payeeNameAmharic || null,
            payeeTin: payeeTin || null,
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
            certifiedBy: auth.username || "Finance Officer",
            remittedToMoREV: false,
          },
        });
      } else if (calc.whtAmount > 0 && voucher.withholdingReceipt) {
        await tx.withholdingTaxReceipt.update({
          where: { id: voucher.withholdingReceipt.id },
          data: {
            grossBase: calc.grossAmount,
            taxRate: calc.whtRate,
            taxWithheld: calc.whtAmount,
            payeeName,
            payeeNameAmharic: payeeNameAmharic || null,
            payeeTin: payeeTin || null,
          },
        });
      } else if (calc.whtAmount === 0 && voucher.withholdingReceipt) {
        await tx.withholdingTaxReceipt.delete({
          where: { id: voucher.withholdingReceipt.id },
        });
        whtReceiptNo = null;
      }

      await tx.paymentVoucher.update({
        where: { id: voucherId },
        data: {
          payeeType,
          payeeName,
          payeeNameAmharic: payeeNameAmharic || null,
          payeeTin,
          payeeVatNo: payeeVatNo || null,
          bankName,
          bankAccountNo: bankAccountNo || null,
          paymentMethod,
          checkOrReferenceNo: checkOrReferenceNo || null,
          projectId: projectId || null,
          description,
          category,
          grossAmount,
          vatRate: calc.vatRate,
          vatAmount: calc.vatAmount,
          totalInvoiceAmount: calc.totalInvoiceAmount,
          whtRate: calc.whtRate,
          whtAmount: calc.whtAmount,
          retentionRate: retentionRate ?? 0,
          retentionAmount: calc.retentionAmount,
          advanceRecovery: advanceRecovery ?? 0,
          otherDeductions: otherDeductions ?? 0,
          netPayable: calc.netPayable,
          voucherDate,
          remarks: remarks || null,
          whtReceiptNo,
        },
      });

      await tx.auditLog.create({
        data: {
          action: "UPDATE_PAYMENT_VOUCHER",
          entity: "PaymentVoucher",
          entityId: voucherId,
          changes: {
            voucherNo: voucher.voucherNo,
            grossAmount,
            netPayable: calc.netPayable,
            updatedBy: auth.username,
          },
        },
      });
    });

    safeRevalidate("/finance/payables");
    safeRevalidate("/finance");

    return {
      success: true,
      message: `Voucher ${voucher.voucherNo} updated successfully.`,
    };
  } catch (error: any) {
    console.error("Error updating payment voucher:", error);
    return { success: false, error: error.message || "Failed to update payment voucher." };
  }
}

export async function createPaymentVoucherFromThreeWayMatch(formData: FormData): Promise<{
  success: boolean;
  message?: string;
  voucherNo?: string;
}> {
  try {
    const auth = await requireModulePermission(undefined, "FINANCE", "CREATE");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized to create payment vouchers." };
    }

    const validation = validateFormData(CreateThreeWayMatchVoucherSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }
    const {
      purchaseOrderId,
      invoiceRef,
      invoiceDate: invoiceDateStr,
      voucherDateEth,
      preparedBy,
      remarks,
      grossAmount: grossAmountOverride,
    } = validation.data;

    const po = await prisma.purchaseOrder.findUnique({
      where: { id: purchaseOrderId },
      include: {
        supplier: true,
        project: true,
        taxConfig: true,
        lines: { include: { material: true } },
        inventoryTransactions: { where: { voucherType: "GRN" } },
      },
    });

    if (!po) {
      return { success: false, message: "Purchase Order not found." };
    }

    if (auth.userId && po.projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId, po.projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }

    // Determine delivered value from lines or override
    let grossAmount = 0;
    if (grossAmountOverride && grossAmountOverride > 0) {
      grossAmount = grossAmountOverride;
    } else {
      grossAmount = po.lines.reduce((sum, line) => {
        const received = Number(line.receivedQuantity) || 0;
        const rate = Number(line.unitPrice) || 0;
        return sum + received * rate;
      }, 0);
    }

    if (grossAmount <= 0) {
      return { success: false, message: "No delivered quantities found to voucher for this Purchase Order." };
    }

    // Tax configuration from PO
    const vatRate = po.taxRate ? Number(po.taxRate) : 15.0;
    const vatAmount = (grossAmount * vatRate) / 100;
    const totalInvoiceAmount = grossAmount + vatAmount;

    // Withholding tax under FDRE Proc. No. 979/2016 Art. 92
    let whtRate = 0;
    if (!po.supplier.tinNumber) {
      whtRate = 30.0;
    } else if (grossAmount >= 10000) {
      whtRate = 3.0;
    }
    const whtAmount = (grossAmount * whtRate) / 100;
    const netPayable = Math.max(0, totalInvoiceAmount - whtAmount);

    const totalVouchers = await prisma.paymentVoucher.count();
    const voucherNo = generatePaymentVoucherNumber(totalVouchers + 1);

    let whtReceiptNo: string | null = null;
    if (whtAmount > 0) {
      const totalReceipts = await prisma.withholdingTaxReceipt.count();
      whtReceiptNo = generateWithholdingReceiptNumber(totalReceipts + 1);
    }

    const voucherDate = invoiceDateStr ? new Date(invoiceDateStr) : new Date();

    const grnNotes = po.inventoryTransactions.map((t) => t.deliveryNoteNo).filter(Boolean).join(", ");
    const description = `Three-way matched disbursement for PO ${po.poNumber} under delivery notes: ${grnNotes || "Model 19 GRN"}`;

    const company = await getCompanySettings();

    const voucher = await prisma.$transaction(async (tx) => {
      return await tx.paymentVoucher.create({
        data: {
          voucherNo,
          voucherDate,
          voucherDateEth: voucherDateEth || "12/04/2016 ዓ.ም",
          payeeType: "SUPPLIER",
          payeeName: po.supplier.name,
          payeeNameAmharic: null,
          payeeTin: po.supplier.tinNumber,
          payeeVatNo: null,
          bankName: "Commercial Bank of Ethiopia",
          bankAccountNo: null,
          paymentMethod: "BANK_TRANSFER",
          projectId: po.projectId || null,
          supplierId: po.supplierId,
          purchaseOrderId: po.id,
          poNumber: po.poNumber,
          invoiceRef,
          description,
          category: "MATERIAL_SUPPLY",
          grossAmount,
          vatRate,
          vatAmount,
          totalInvoiceAmount,
          whtRate,
          whtAmount,
          whtReceiptNo,
          retentionRate: 0,
          retentionAmount: 0,
          advanceRecovery: 0,
          otherDeductions: 0,
          netPayable,
          currency: "ETB",
          status: "AUDITED",
          preparedBy: preparedBy || "Finance Cost Controller",
          auditedBy: "Automated 3-Way Matching Engine",
          remarks: remarks || `3-Way Match Verified (PO ${po.poNumber} <-> GRN Model 19 <-> Invoice ${invoiceRef})`,
          ...(whtReceiptNo && whtAmount > 0
            ? {
                withholdingReceipt: {
                  create: {
                    receiptNo: whtReceiptNo,
                    receiptDate: voucherDate,
                    receiptDateEth: voucherDateEth || "12/04/2016 ዓ.ም",
                    withholdingAgentName: company.companyNameEn,
                    withholdingAgentTin: company.tinNumber,
                    payeeName: po.supplier.name,
                    payeeTin: po.supplier.tinNumber,
                    taxReason: whtRate === 30 ? "NON_TIN_PENALTY" : "SUPPLY_OF_GOODS",
                    statutoryArticle:
                      whtRate === 30
                        ? "Proclamation No. 979/2016 Art. 92(3)"
                        : "Proclamation No. 979/2016 Art. 92(1)",
                    grossBase: grossAmount,
                    taxRate: whtRate,
                    taxWithheld: whtAmount,
                    certifiedBy: preparedBy || "Finance Cost Controller",
                  },
                },
              }
            : {}),
        },
      });
    });

    await prisma.auditLog.create({
      data: {
        action: "THREE_WAY_MATCH_PAYMENT_VOUCHER_CREATED",
        entity: "PaymentVoucher",
        entityId: voucher.id,
        changes: {
          voucherNo,
          poNumber: po.poNumber,
          supplier: po.supplier.name,
          invoiceRef,
          grossAmount,
          netPayable,
        },
      },
    });

    await startWorkflowForEntity({
      entityType: "PaymentVoucher",
      entityId: voucher.id,
      entityRef: voucherNo,
      entityTitle: `${voucherNo} - ${po.supplier.name}`,
      amount: netPayable,
      projectId: po.projectId,
      department: "Finance & Accounts",
      documentCategory: "MATERIAL_PAYMENT",
      submittedByName: preparedBy || "Finance Cost Controller",
    });

    safeRevalidate("/finance/payables");
    safeRevalidate("/finance");
    safeRevalidate("/procurement/orders");
    safeRevalidate(`/procurement/orders/${purchaseOrderId}`);
    safeRevalidate("/approvals");

    return { success: true, voucherNo: voucher.voucherNo };
  } catch (error: any) {
    console.error("Error creating 3-way matched voucher:", error);
    return { success: false, message: error?.message || "Failed to create payment voucher." };
  }
}

/**
 * Automatically generate official Payment Voucher (Model PV-01) from an approved Subcontractor Interim Payment Certificate (IPC)
 */
export async function createPaymentVoucherFromIPC(formData: FormData): Promise<{
  success: boolean;
  message?: string;
  voucherNo?: string;
  voucherId?: string;
}> {
  try {
    const auth = await requireModulePermission(undefined, "FINANCE", "CREATE");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized to create payment vouchers." };
    }

    const validation = validateFormData(CreateSubcontractorIpcVoucherSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }

    const {
      paymentCertificateId,
      invoiceRef,
      bankName,
      bankAccountNo,
      paymentMethod,
      checkOrReferenceNo,
      voucherDateEth,
      preparedBy,
      remarks,
      autoApprove,
    } = validation.data;

    const cert = await prisma.paymentCertificate.findUnique({
      where: { id: paymentCertificateId },
      include: {
        subContractor: {
          include: { project: true },
        },
      },
    });

    if (!cert) {
      return { success: false, message: "Subcontractor Payment Certificate not found." };
    }

    if (cert.paymentVoucherId) {
      const existingVoucher = await prisma.paymentVoucher.findUnique({
        where: { id: cert.paymentVoucherId },
      });
      return {
        success: false,
        message: `This certificate is already linked to Payment Voucher ${existingVoucher?.voucherNo || cert.paymentVoucherId}.`,
      };
    }

    if (auth.userId && cert.subContractor.projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId, cert.subContractor.projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }

    const totalVouchers = await prisma.paymentVoucher.count();
    const voucherNo = generatePaymentVoucherNumber(totalVouchers + 1);
    const voucherDate = new Date();

    const grossAmount = Number(cert.grossAmount || cert.amount || 0);
    const vatRate = Number(cert.vatRate || 15.0);
    const vatAmount = Number(cert.vatAmount || 0);
    const totalInvoiceAmount = grossAmount + vatAmount;

    const whtRate = Number(cert.whtRate || 2.0);
    const whtAmount = Number(cert.whtAmount || 0);
    const retentionRate = 5.0;
    const retentionAmount = Number(cert.retentionDeduction || 0);
    const advanceRecovery = Number(cert.advanceDeduction || 0);
    const otherDeductions = Number(cert.materialFuelDeduction || 0) + Number(cert.otherDeductions || 0);
    const netPayable = Number(
      cert.netPayable || Math.max(0, totalInvoiceAmount - whtAmount - retentionAmount - advanceRecovery - otherDeductions)
    );

    let whtReceiptNo: string | null = null;
    if (whtAmount > 0) {
      const totalReceipts = await prisma.withholdingTaxReceipt.count();
      whtReceiptNo = generateWithholdingReceiptNumber(totalReceipts + 1);
    }

    const company = await getCompanySettings();

    const voucher = await prisma.paymentVoucher.create({
      data: {
        voucherNo,
        voucherDate,
        voucherDateEth: voucherDateEth || "12/04/2016 ዓ.ም",
        payeeType: "SUBCONTRACTOR",
        payeeName: cert.subContractor.name,
        payeeTin: cert.subContractor.tinNumber,
        payeeVatNo: cert.subContractor.vatNumber,
        bankName: bankName || "Commercial Bank of Ethiopia",
        bankAccountNo,
        paymentMethod: paymentMethod || "BANK_TRANSFER",
        checkOrReferenceNo,
        projectId: cert.subContractor.projectId,
        subContractorId: cert.subContractorId,
        ipcNumber: cert.certificateNo,
        invoiceRef: invoiceRef || cert.certificateNo,
        description: `Subcontractor Interim Payment Certificate ${cert.certificateNo} - ${cert.subContractor.name} (${cert.subContractor.trade}): ${cert.description}`,
        category: "SUBCONTRACT_WORK",
        grossAmount,
        vatRate,
        vatAmount,
        totalInvoiceAmount,
        whtRate,
        whtAmount,
        whtReceiptNo,
        retentionRate,
        retentionAmount,
        advanceRecovery,
        otherDeductions,
        netPayable,
        currency: "ETB",
        status: autoApprove ? "APPROVED" : "DRAFT",
        preparedBy: preparedBy || "Senior Quantity Surveyor & AP Accountant",
        remarks: remarks || `Generated via Subcontractor IPC Automation (${cert.certificateNo})`,
        ...(whtReceiptNo && whtAmount > 0
          ? {
              withholdingReceipt: {
                create: {
                  receiptNo: whtReceiptNo,
                  receiptDate: voucherDate,
                  receiptDateEth: voucherDateEth || "12/04/2016 ዓ.ም",
                  withholdingAgentName: company.companyNameEn,
                  withholdingAgentTin: company.tinNumber,
                  payeeName: cert.subContractor.name,
                  payeeTin: cert.subContractor.tinNumber,
                  taxReason: "SUPPLY_OF_SERVICES",
                  statutoryArticle: "Proclamation No. 979/2016 Art. 92(1)",
                  grossBase: grossAmount,
                  taxRate: whtRate,
                  taxWithheld: whtAmount,
                  certifiedBy: preparedBy || "Senior Quantity Surveyor & AP Accountant",
                },
              },
            }
          : {}),
      },
    });

    // Link certificate to voucher and mark APPROVED
    await prisma.paymentCertificate.update({
      where: { id: cert.id },
      data: {
        paymentVoucherId: voucher.id,
        status: "APPROVED",
      },
    });

    // Amortize advance and retention on subcontractor master if applicable
    if (advanceRecovery > 0 || retentionAmount > 0) {
      await prisma.subContractor.update({
        where: { id: cert.subContractorId },
        data: {
          recoveredAdvance: { increment: advanceRecovery },
          cumulativeRetention: { increment: retentionAmount },
        },
      });
    }

    await prisma.auditLog.create({
      data: {
        action: "CREATE_PAYMENT_VOUCHER_FROM_IPC",
        entity: "PaymentVoucher",
        entityId: voucher.id,
        changes: {
          voucherNo,
          ipcNumber: cert.certificateNo,
          certificateId: cert.id,
          subContractorName: cert.subContractor.name,
          grossAmount,
          netPayable,
          whtReceiptNo,
          status: voucher.status,
        },
      },
    });

    safeRevalidate("/finance/payables");
    safeRevalidate("/finance");
    safeRevalidate("/contracts/certificates");
    safeRevalidate(`/contracts/certificates/${cert.id}`);

    return {
      success: true,
      message: `Payment Voucher ${voucherNo} generated successfully for Subcontractor IPC ${cert.certificateNo}!`,
      voucherNo,
      voucherId: voucher.id,
    };
  } catch (err: any) {
    console.error("Error creating payment voucher from IPC:", err);
    return { success: false, message: err.message || "Failed to create payment voucher from IPC." };
  }
}

/**
 * Retrieves the next available check leaf serial number from the bank chequebook
 */
export async function getNextAvailableCheckNumber(bankAccountId?: string) {
  try {
    const where: any = { status: "AVAILABLE" };
    if (bankAccountId) where.bankAccountId = bankAccountId;
    const check = await prisma.bankCheck.findFirst({
      where,
      orderBy: { checkNumber: "asc" },
      select: {
        id: true,
        checkNumber: true,
        bankAccount: { select: { id: true, bankName: true, accountNumber: true } },
      },
    });
    return {
      success: true,
      checkNumber: check?.checkNumber || null,
      bankAccount: check?.bankAccount || null,
    };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}



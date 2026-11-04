"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import { requireModulePermission } from "@/lib/permissions";
import { requireProjectTaskAccess } from "@/lib/projectAccess";

/**
 * Generate sequential Client Invoice Number: INV/YYYY/XXXX
 */
export async function getNextInvoiceNumber(): Promise<string> {
  const currentYear = new Date().getFullYear();
  const prefix = `INV/${currentYear}/`;

  const count = await prisma.clientInvoice.count({
    where: {
      invoiceNo: {
        startsWith: prefix,
      },
    },
  });

  return `${prefix}${(count + 1).toString().padStart(4, "0")}`;
}

/**
 * Generate sequential Cash Receipt Voucher Number: CRV/YYYY/XXXX
 */
export async function getNextReceiptNumber(): Promise<string> {
  const currentYear = new Date().getFullYear();
  const prefix = `CRV/${currentYear}/`;

  const count = await prisma.cashReceiptVoucher.count({
    where: {
      receiptNo: {
        startsWith: prefix,
      },
    },
  });

  return `${prefix}${(count + 1).toString().padStart(4, "0")}`;
}

/**
 * Create a new Client Billing Invoice (Model CR-01)
 */
export async function createClientInvoice(formData: FormData) {
  try {
    const auth = await requireModulePermission(undefined, "FINANCE", "CREATE");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized to create client invoices." };
    }

    const contractId = (formData.get("contractId") as string)?.trim();
    const projectId = (formData.get("projectId") as string)?.trim();
    const billingPeriod = (formData.get("billingPeriod") as string)?.trim();
    const ipcNumber = (formData.get("ipcNumber") as string)?.trim() || null;
    const title = (formData.get("title") as string)?.trim();
    const description = (formData.get("description") as string)?.trim();

    const grossValuation = Math.max(0, parseFloat((formData.get("grossValuation") as string) || "0"));
    const advanceAmortization = Math.max(0, parseFloat((formData.get("advanceAmortization") as string) || "0"));
    const retentionWithheld = Math.max(0, parseFloat((formData.get("retentionWithheld") as string) || "0"));
    const otherDeductions = Math.max(0, parseFloat((formData.get("otherDeductions") as string) || "0"));
    
    const dueDateStr = (formData.get("dueDate") as string)?.trim();
    const clientCertRef = (formData.get("clientCertRef") as string)?.trim() || null;

    if (!contractId || !projectId || !title || !description || !grossValuation) {
      return { success: false, message: "Missing required invoice fields." };
    }

    if (auth.userId && projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId, projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }

    const contract = await prisma.contract.findUnique({
      where: { id: contractId },
    });

    if (!contract) {
      return { success: false, message: "Prime contract not found." };
    }

    // Taxes
    const vatRate = 15.0;
    const vatAmount = Math.round(grossValuation * 0.15 * 100) / 100;

    const whtRate = 2.0;
    const whtAmount = Math.round(grossValuation * 0.02 * 100) / 100;

    const totalInvoiceAmount = Math.round((grossValuation - advanceAmortization - retentionWithheld - otherDeductions + vatAmount) * 100) / 100;
    const netAmountBilled = Math.round((totalInvoiceAmount - whtAmount) * 100) / 100;

    const now = new Date();
    const ethDateStr = formatEthiopianDate(now, "short");
    const dueDate = dueDateStr ? new Date(dueDateStr) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    const invoiceNo = await getNextInvoiceNumber();

    let createdId = "";

    await prisma.$transaction(async (tx) => {
      const inv = await tx.clientInvoice.create({
        data: {
          invoiceNo,
          formCode: "MODEL CR-01",
          docRef: "OF/AGA/FIN/012",
          issueNo: "02 • 2026",
          contractId,
          projectId,
          clientName: contract.clientName,
          clientTin: contract.clientTin,
          billingPeriod: billingPeriod || `Month of ${now.toLocaleString("default", { month: "short", year: "numeric" })}`,
          ipcNumber,
          title,
          description,
          grossValuation,
          advanceAmortization,
          retentionWithheld,
          otherDeductions,
          vatRate,
          vatAmount,
          whtRate,
          whtAmount,
          totalInvoiceAmount,
          netAmountBilled,
          paidAmount: 0.0,
          balanceDue: netAmountBilled,
          issueDate: now,
          issueDateEth: `${ethDateStr} ዓ.ም`,
          dueDate,
          status: "CLIENT_CERTIFIED",
          certifiedByClient: true,
          clientCertDate: now,
          clientCertRef,
          preparedBy: "Senior Commercial Billing QS",
          approvedBy: "Finance & Commercial Director",
        },
      });

      createdId = inv.id;

      // Audit Log
      await tx.auditLog.create({
        data: {
          action: "CREATE_CLIENT_INVOICE",
          entity: "ClientInvoice",
          entityId: inv.id,
          changes: {
            invoiceNo,
            contractId,
            clientName: contract.clientName,
            grossValuation,
            netAmountBilled,
          },
        },
      });
    });

    revalidatePath("/finance/receivables");
    revalidatePath("/finance/statements");
    revalidatePath("/finance");

    return {
      success: true,
      message: `Client Billing Invoice ${invoiceNo} created successfully!`,
      invoiceId: createdId,
    };
  } catch (error: any) {
    console.error("Error creating client invoice:", error);
    return {
      success: false,
      message: error?.message || "Failed to create client invoice.",
    };
  }
}

/**
 * Record a Cash Receipt Voucher (CRV / Model RV-01) against a Client Invoice or Contract
 */
export async function recordCashReceiptVoucher(formData: FormData) {
  try {
    const auth = await requireModulePermission(undefined, "FINANCE", "CREATE");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized to record cash receipts." };
    }

    const clientInvoiceId = (formData.get("clientInvoiceId") as string)?.trim() || null;
    const contractId = (formData.get("contractId") as string)?.trim() || null;
    const projectId = (formData.get("projectId") as string)?.trim() || null;
    const receivedFrom = (formData.get("receivedFrom") as string)?.trim();
    const payerTin = (formData.get("payerTin") as string)?.trim() || null;

    const amount = Math.max(0, parseFloat((formData.get("amount") as string) || "0"));
    const clientWhtDeducted = Math.max(0, parseFloat((formData.get("clientWhtDeducted") as string) || "0"));
    const whtReceiptNo = (formData.get("whtReceiptNo") as string)?.trim() || null;

    const paymentMethod = (formData.get("paymentMethod") as string)?.trim() || "BANK_TRANSFER";
    const bankName = (formData.get("bankName") as string)?.trim() || "Commercial Bank of Ethiopia (CBE)";
    const bankBranch = (formData.get("bankBranch") as string)?.trim() || null;
    const accountNumber = (formData.get("accountNumber") as string)?.trim() || null;
    const transactionRef = (formData.get("transactionRef") as string)?.trim() || null;
    const description = (formData.get("description") as string)?.trim();

    if (!receivedFrom || !description || amount <= 0) {
      return { success: false, message: "Valid payer, description, and collected amount are required." };
    }

    let resolvedProjectId = projectId;
    if (!resolvedProjectId && clientInvoiceId) {
      const inv = await prisma.clientInvoice.findUnique({
        where: { id: clientInvoiceId },
        select: { projectId: true },
      });
      resolvedProjectId = inv?.projectId || null;
    }
    if (auth.userId && resolvedProjectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId, resolvedProjectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }

    const totalCreditSettled = Math.round((amount + clientWhtDeducted) * 100) / 100;
    const now = new Date();
    const ethDateStr = formatEthiopianDate(now, "short");
    const receiptNo = await getNextReceiptNumber();

    let createdReceiptId = "";

    await prisma.$transaction(async (tx) => {
      // 1. Create CashReceiptVoucher
      const crv = await tx.cashReceiptVoucher.create({
        data: {
          receiptNo,
          formCode: "MODEL RV-01",
          docRef: "OF/AGA/FIN/014",
          receiptDate: now,
          receiptDateEth: `${ethDateStr} ዓ.ም`,
          clientInvoiceId,
          contractId,
          projectId,
          receivedFrom,
          payerTin,
          amount,
          clientWhtDeducted,
          whtReceiptNo,
          totalCreditSettled,
          paymentMethod,
          bankName,
          bankBranch,
          accountNumber,
          transactionRef,
          description,
          status: "APPROVED",
          glJournalPosted: true,
          glJournalRef: `JV-${receiptNo.replace("CRV-", "")}`,
          cashier: "Main Treasury Cashier (Senait K.)",
          auditedBy: "Internal Audit Manager",
          approvedBy: "Finance & Commercial Director",
        },
      });

      createdReceiptId = crv.id;

      // 2. If allocated to ClientInvoice, update invoice paidAmount and balanceDue
      if (clientInvoiceId) {
        const inv = await tx.clientInvoice.findUnique({
          where: { id: clientInvoiceId },
        });

        if (inv) {
          const newPaidAmount = Math.round((Number(inv.paidAmount) + totalCreditSettled) * 100) / 100;
          const newBalanceDue = Math.max(0, Math.round((Number(inv.netAmountBilled) - newPaidAmount) * 100) / 100);
          const newStatus = newBalanceDue <= 0 ? "PAID" : "PARTIALLY_COLLECTED";

          await tx.clientInvoice.update({
            where: { id: clientInvoiceId },
            data: {
              paidAmount: newPaidAmount,
              balanceDue: newBalanceDue,
              status: newStatus,
            },
          });
        }
      }

      // 3. Update Chart of Accounts balances:
      // Debit Cash in Bank (1000): +amount
      // Credit Accounts Receivable (1200): -totalCreditSettled
      const bankAccount = await tx.account.findFirst({
        where: { accountCode: "1000" },
      });
      if (bankAccount) {
        await tx.account.update({
          where: { id: bankAccount.id },
          data: { balance: { increment: amount } },
        });
      }

      const arAccount = await tx.account.findFirst({
        where: { accountCode: "1200" },
      });
      if (arAccount) {
        await tx.account.update({
          where: { id: arAccount.id },
          data: { balance: { decrement: totalCreditSettled } },
        });
      }

      // 4. Audit Trail
      await tx.auditLog.create({
        data: {
          action: "RECORD_CASH_RECEIPT",
          entity: "CashReceiptVoucher",
          entityId: crv.id,
          changes: {
            receiptNo,
            receivedFrom,
            amount,
            clientWhtDeducted,
            totalCreditSettled,
            clientInvoiceId,
          },
        },
      });
    });

    revalidatePath("/finance/receivables");
    revalidatePath("/finance/statements");
    revalidatePath("/finance");

    return {
      success: true,
      message: `Cash Receipt Voucher ${receiptNo} recorded successfully!`,
      receiptId: createdReceiptId,
    };
  } catch (error: any) {
    console.error("Error recording cash receipt voucher:", error);
    return {
      success: false,
      message: error?.message || "Failed to record cash receipt voucher.",
    };
  }
}

/**
 * Update Client Invoice Status
 */
export async function updateInvoiceStatus(id: string, newStatus: string) {
  try {
    const auth = await requireModulePermission(undefined, "FINANCE", "UPDATE");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized to update invoice status." };
    }

    const inv = await prisma.clientInvoice.findUnique({
      where: { id },
    });

    if (!inv) {
      return { success: false, message: "Invoice not found." };
    }

    if (auth.userId && inv.projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId, inv.projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }

    await prisma.clientInvoice.update({
      where: { id },
      data: { status: newStatus },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_INVOICE_STATUS",
        entity: "ClientInvoice",
        entityId: id,
        changes: { previous: inv.status, updated: newStatus, updatedBy: auth.username },
      },
    });

    revalidatePath("/finance/receivables");

    return { success: true, message: `Invoice status updated to ${newStatus}.` };
  } catch (error: any) {
    console.error("Error updating invoice status:", error);
    return { success: false, message: error?.message || "Failed to update status." };
  }
}

/**
 * Update Client Invoice details
 */
export async function updateClientInvoice(id: string, formData: FormData) {
  try {
    const auth = await requireModulePermission(undefined, "FINANCE", "UPDATE");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized to update client invoices." };
    }

    const inv = await prisma.clientInvoice.findUnique({
      where: { id },
      include: { receipts: true },
    });

    if (!inv) {
      return { success: false, message: "Client invoice not found." };
    }

    if (auth.userId && inv.projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId, inv.projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }

    if (inv.status === "PAID") {
      return { success: false, message: "Cannot edit an invoice that is already fully PAID." };
    }

    const title = (formData.get("title") as string)?.trim() || inv.title;
    const description = (formData.get("description") as string)?.trim() || inv.description;
    const billingPeriod = (formData.get("billingPeriod") as string)?.trim() || inv.billingPeriod;
    const ipcNumber = (formData.get("ipcNumber") as string)?.trim() || inv.ipcNumber;
    const dueDateStr = (formData.get("dueDate") as string)?.trim();
    const dueDate = dueDateStr ? new Date(dueDateStr) : inv.dueDate;

    let grossValuation = Number(inv.grossValuation);
    let advanceAmortization = Number(inv.advanceAmortization);
    let retentionWithheld = Number(inv.retentionWithheld);
    let otherDeductions = Number(inv.otherDeductions);
    let vatAmount = Number(inv.vatAmount);
    let whtAmount = Number(inv.whtAmount);
    let totalInvoiceAmount = Number(inv.totalInvoiceAmount);
    let netAmountBilled = Number(inv.netAmountBilled);
    let balanceDue = Number(inv.balanceDue);

    if (inv.receipts.length === 0 && formData.has("grossValuation")) {
      const newGross = parseFloat((formData.get("grossValuation") as string) || "0");
      if (newGross > 0) {
        grossValuation = newGross;
        advanceAmortization = Math.max(0, parseFloat((formData.get("advanceAmortization") as string) || "0"));
        retentionWithheld = Math.max(0, parseFloat((formData.get("retentionWithheld") as string) || "0"));
        otherDeductions = Math.max(0, parseFloat((formData.get("otherDeductions") as string) || "0"));
        vatAmount = Math.round(grossValuation * 0.15 * 100) / 100;
        whtAmount = Math.round(grossValuation * 0.02 * 100) / 100;
        totalInvoiceAmount = Math.round((grossValuation - advanceAmortization - retentionWithheld - otherDeductions + vatAmount) * 100) / 100;
        netAmountBilled = Math.round((totalInvoiceAmount - whtAmount) * 100) / 100;
        balanceDue = netAmountBilled;
      }
    }

    await prisma.clientInvoice.update({
      where: { id },
      data: {
        title,
        description,
        billingPeriod,
        ipcNumber,
        dueDate,
        grossValuation,
        advanceAmortization,
        retentionWithheld,
        otherDeductions,
        vatAmount,
        whtAmount,
        totalInvoiceAmount,
        netAmountBilled,
        balanceDue,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_CLIENT_INVOICE",
        entity: "ClientInvoice",
        entityId: id,
        changes: {
          invoiceNo: inv.invoiceNo,
          title,
          grossValuation,
          netAmountBilled,
          updatedBy: auth.username,
        },
      },
    });

    revalidatePath("/finance/receivables");
    revalidatePath("/finance");

    return { success: true, message: `Client Invoice "${inv.invoiceNo}" updated successfully.` };
  } catch (error: any) {
    console.error("Error updating client invoice:", error);
    return { success: false, message: error?.message || "Failed to update client invoice." };
  }
}

/**
 * Delete draft Client Invoice
 */
export async function deleteClientInvoice(id: string) {
  try {
    const auth = await requireModulePermission(undefined, "FINANCE", "DELETE");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized to delete client invoices." };
    }

    const inv = await prisma.clientInvoice.findUnique({
      where: { id },
      include: { receipts: true },
    });

    if (!inv) {
      return { success: false, message: "Invoice not found." };
    }

    if (auth.userId && inv.projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId, inv.projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }

    if (inv.receipts && inv.receipts.length > 0) {
      return {
        success: false,
        message: "Cannot delete invoice with recorded cash receipt vouchers. Delete receipts first.",
      };
    }

    await prisma.clientInvoice.delete({
      where: { id },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_CLIENT_INVOICE",
        entity: "ClientInvoice",
        entityId: id,
        changes: { invoiceNo: inv.invoiceNo, clientName: inv.clientName, deletedBy: auth.username },
      },
    });

    revalidatePath("/finance/receivables");

    return { success: true, message: "Client invoice deleted successfully." };
  } catch (error: any) {
    console.error("Error deleting client invoice:", error);
    return { success: false, message: error?.message || "Failed to delete invoice." };
  }
}

/**
 * Delete Cash Receipt Voucher
 */
export async function deleteCashReceiptVoucher(id: string) {
  try {
    const auth = await requireModulePermission(undefined, "FINANCE", "DELETE");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized to delete cash receipt vouchers." };
    }

    const crv = await prisma.cashReceiptVoucher.findUnique({
      where: { id },
      include: { clientInvoice: true },
    });

    if (!crv) {
      return { success: false, message: "Receipt voucher not found." };
    }

    const targetProjId = crv.projectId || crv.clientInvoice?.projectId;
    if (auth.userId && targetProjId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId, targetProjId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }

    await prisma.$transaction(async (tx) => {
      // Revert invoice paid balance if linked
      if (crv.clientInvoiceId && crv.clientInvoice) {
        const inv = crv.clientInvoice;
        const newPaidAmount = Math.max(0, Math.round((Number(inv.paidAmount) - Number(crv.totalCreditSettled)) * 100) / 100);
        const newBalanceDue = Math.round((Number(inv.netAmountBilled) - newPaidAmount) * 100) / 100;
        const newStatus = newPaidAmount === 0 ? "CLIENT_CERTIFIED" : "PARTIALLY_COLLECTED";

        await tx.clientInvoice.update({
          where: { id: crv.clientInvoiceId },
          data: {
            paidAmount: newPaidAmount,
            balanceDue: newBalanceDue,
            status: newStatus,
          },
        });
      }

      // Revert GL Account balances
      const bankAccount = await tx.account.findFirst({
        where: { accountCode: "1000" },
      });
      if (bankAccount) {
        await tx.account.update({
          where: { id: bankAccount.id },
          data: { balance: { decrement: Number(crv.amount) } },
        });
      }

      const arAccount = await tx.account.findFirst({
        where: { accountCode: "1200" },
      });
      if (arAccount) {
        await tx.account.update({
          where: { id: arAccount.id },
          data: { balance: { increment: Number(crv.totalCreditSettled) } },
        });
      }

      await tx.cashReceiptVoucher.delete({
        where: { id },
      });

      await tx.auditLog.create({
        data: {
          action: "DELETE_CASH_RECEIPT_VOUCHER",
          entity: "CashReceiptVoucher",
          entityId: id,
          changes: { receiptNo: crv.receiptNo, amount: Number(crv.amount), deletedBy: auth.username },
        },
      });
    });

    revalidatePath("/finance/receivables");
    revalidatePath("/finance");

    return { success: true, message: "Receipt voucher deleted and ledger reversed successfully." };
  } catch (error: any) {
    console.error("Error deleting receipt voucher:", error);
    return { success: false, message: error?.message || "Failed to delete receipt voucher." };
  }
}

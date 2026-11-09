"use server";

import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export interface RecordRemittanceInput {
  declarationType: "VAT_01" | "WHT_01" | "PIT_01" | "PEN_01" | "CIT_SCHEDULE_C";
  taxPeriod: string;
  month: number;
  year: number;
  amount: number;
  remittanceDate: string;
  remittanceDateEth?: string;
  eTaxBatchRef: string;
  bankSlipNo: string;
  bankName: string;
  notes?: string;
  postToGeneralLedger?: boolean;
}

export async function recordTaxRemittance(input: RecordRemittanceInput) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    throw new Error("Unauthorized - You must be signed in to record tax remittances");
  }

  const userId = (session.user as any)?.id;
  const userName = session.user.name || "Finance Officer";

  // If WHT declaration, also mark matching WithholdingTaxReceipt records as remitted
  if (input.declarationType === "WHT_01") {
    try {
      await prisma.withholdingTaxReceipt.updateMany({
        where: {
          remittedToMoREV: false,
        },
        data: {
          remittedToMoREV: true,
          remittanceDate: new Date(input.remittanceDate),
          morevBatchRef: input.eTaxBatchRef,
        },
      });
    } catch (err) {
      console.warn("Could not batch update WHT receipts:", err);
    }
  }

  const jvReference = `JV-TAX-${input.declarationType}-${input.year}-${String(input.month).padStart(2, "0")}`;

  // If requested, post settlement journal voucher directly to General Ledger
  if (input.postToGeneralLedger && input.amount > 0) {
    try {
      const payableAccountCode = input.declarationType === "WHT_01" ? "2120" : "2200";

      // Ensure liability account exists
      const payableAcc = await prisma.account.upsert({
        where: { accountCode: payableAccountCode },
        update: {},
        create: {
          accountCode: payableAccountCode,
          accountName:
            payableAccountCode === "2120"
              ? "Statutory Withholding Tax Payable (MoREV)"
              : "Statutory Employment Tax & Pension Payable (MoREV & POEPA)",
          type: "LIABILITY",
          balance: 0,
        },
      });

      // Ensure cash in bank account exists
      const bankAcc = await prisma.account.upsert({
        where: { accountCode: "1000" },
        update: {},
        create: {
          accountCode: "1000",
          accountName: "Cash in Bank - Commercial Bank of Ethiopia (CBE)",
          type: "ASSET",
          balance: 0,
        },
      });

      const txDate = new Date(input.remittanceDate);
      const desc = `Statutory Remittance Settlement: ${input.taxPeriod} ${input.declarationType} via ${input.bankName} (Slip: ${input.bankSlipNo})`;

      await prisma.$transaction(async (tx) => {
        // 1. Debit Liability (Decrease Tax/Pension Payable)
        await tx.transaction.create({
          data: {
            accountId: payableAcc.id,
            type: "DEBIT",
            amount: input.amount,
            description: desc,
            reference: jvReference,
            transactionDate: txDate,
          },
        });
        await tx.account.update({
          where: { id: payableAcc.id },
          data: { balance: { decrement: input.amount } },
        });

        // 2. Credit Bank (Decrease Cash at Bank)
        await tx.transaction.create({
          data: {
            accountId: bankAcc.id,
            type: "CREDIT",
            amount: input.amount,
            description: desc,
            reference: jvReference,
            transactionDate: txDate,
          },
        });
        await tx.account.update({
          where: { id: bankAcc.id },
          data: { balance: { decrement: input.amount } },
        });
      });
    } catch (glErr) {
      console.warn("Failed to automatically post settlement JV to General Ledger:", glErr);
    }
  }

  // Record audit log entry
  const auditLog = await prisma.auditLog.create({
    data: {
      action: "STATUTORY_TAX_REMITTANCE",
      entity: "TAX_DECLARATION",
      entityId: `${input.declarationType}-${input.year}-${String(input.month).padStart(2, "0")}`,
      userId: userId || undefined,
      changes: {
        declarationType: input.declarationType,
        taxPeriod: input.taxPeriod,
        month: input.month,
        year: input.year,
        amount: input.amount,
        remittanceDate: input.remittanceDate,
        remittanceDateEth: input.remittanceDateEth || "",
        eTaxBatchRef: input.eTaxBatchRef,
        bankSlipNo: input.bankSlipNo,
        bankName: input.bankName,
        jvReference: input.postToGeneralLedger ? jvReference : null,
        recordedBy: userName,
        notes: input.notes || "",
        recordedAt: new Date().toISOString(),
      },
    },
  });

  revalidatePath("/finance/declarations");
  revalidatePath("/finance/ledger");
  revalidatePath("/finance/statements");
  revalidatePath("/finance");
  return { success: true, id: auditLog.id, jvReference };
}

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
        recordedBy: userName,
        notes: input.notes || "",
        recordedAt: new Date().toISOString(),
      },
    },
  });

  revalidatePath("/finance/declarations");
  revalidatePath("/finance");
  return { success: true, id: auditLog.id };
}

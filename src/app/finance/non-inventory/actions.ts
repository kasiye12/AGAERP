"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import {
  validateFormData,
  CreateNonInventoryPaymentSchema,
  CreateWorkAdvanceSettlementSchema,
} from "@/lib/validation";
import { requireModulePermission } from "@/lib/permissions";

// 9 Dedicated Non-Inventory Payment Categories:
export const NON_INVENTORY_CATEGORIES = {
  WORK_ADVANCE: {
    code: "WORK_ADVANCE",
    nameEn: "Work Advance Payment",
    nameAm: "የስራ ማስኬጃ ቅድመ ክፍያ",
    description: "Operational cash advance to project engineers, site supervisors, and project managers for immediate site operations.",
  },
  TRANSPORTATION: {
    code: "TRANSPORTATION",
    nameEn: "Transportation Payment",
    nameAm: "የትራንስፖርትና ጭነት ክፍያ",
    description: "Freight haulage, equipment mobilization fares, vehicle dispatch, and taxi/transit expenses.",
  },
  FUEL_LUBRICANT: {
    code: "FUEL_LUBRICANT",
    nameEn: "Fuel and Lubricant Expenses",
    nameAm: "የነዳጅና ቅባት ወጪ",
    description: "Diesel fuel bulk purchases, petrol station coupons, engine lubricants, and hydraulic fluids.",
  },
  TRAVEL_ACCOMMODATION: {
    code: "TRAVEL_ACCOMMODATION",
    nameEn: "Accommodation and Travel Expenses",
    nameAm: "የአዳርና ጉዞ ወጪ",
    description: "Hotel lodging, camp accommodation, flight tickets, and transit mission housing.",
  },
  PER_DIEM: {
    code: "PER_DIEM",
    nameEn: "Per Diem Payment",
    nameAm: "የውሎ አበል ክፍያ",
    description: "Daily subsistence allowance for supervisory staff, engineers, and management field missions.",
  },
  OFFICE_ADMIN: {
    code: "OFFICE_ADMIN",
    nameEn: "Office and Administrative Expenses",
    nameAm: "የቢሮና አስተዳደራዊ ወጪ",
    description: "Stationery, printing, documentation, cleaning consumables, drinking water, and site office supplies.",
  },
  UTILITY: {
    code: "UTILITY",
    nameEn: "Utility Payments",
    nameAm: "የመገልገያ አገልግሎት ክፍያዎች",
    description: "Ethiopian Electric Utility (EEU/EEP), Ethio Telecom Internet/GSM, and Water & Sewerage Authority bills.",
  },
  MAINTENANCE_REPAIR: {
    code: "MAINTENANCE_REPAIR",
    nameEn: "Maintenance and Repair Expenses",
    nameAm: "የጥገናና እድሳት ወጪ",
    description: "Site camp facilities repair, generator servicing, electrical fixes, and non-capital tool maintenance.",
  },
  OTHER_OPERATIONAL: {
    code: "OTHER_OPERATIONAL",
    nameEn: "Other Operational Expenses",
    nameAm: "ሌሎች ልዩ ልዩ የስራ ማስኬጃ ወጪዎች",
    description: "Sundry municipal permits, community compensation, emergency site incidentals, and project levies.",
  },
} as const;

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

    revalidatePath("/finance/non-inventory");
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

    revalidatePath("/finance/non-inventory");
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

    revalidatePath("/finance/non-inventory");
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
    const paymentMethod = (formData.get("paymentMethod") as string) || "BANK_TRANSFER";
    const bankName = (formData.get("bankName") as string) || null;
    const bankAccountNo = (formData.get("bankAccountNo") as string) || null;
    const chequeNo = (formData.get("chequeNo") as string) || null;
    const referenceNo = (formData.get("referenceNo") as string) || null;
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

    // If Cheque Payment and chequeNo provided, check if a matching BankAccount exists to register a BankCheck
    if (paymentMethod === "CHEQUE" && chequeNo && bankName) {
      try {
        const bankAccount = await prisma.bankAccount.findFirst({
          where: { bankName: { contains: bankName, mode: "insensitive" } },
        });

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
            },
          });
        }
      } catch (checkErr) {
        console.warn("Could not auto-register BankCheck record:", checkErr);
      }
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

    revalidatePath("/finance/non-inventory");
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

    revalidatePath("/finance/non-inventory");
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

    revalidatePath("/finance/non-inventory");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to cancel non-inventory payment." };
  }
}

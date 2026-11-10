"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import { requireModulePermission } from "@/lib/permissions";
import { requireProjectTaskAccess } from "@/lib/projectAccess";
import { startWorkflowForEntity, executeWorkflowAction } from "@/lib/workflowEngine";

/**
 * Generate sequential Payment Voucher Number: PV-YYYY-XXXX
 */
async function generatePaymentVoucherNo(): Promise<string> {
  const currentYear = new Date().getFullYear();
  const prefix = `PV-${currentYear}-`;

  const lastVoucher = await prisma.paymentVoucher.findFirst({
    where: { voucherNo: { startsWith: prefix } },
    orderBy: { voucherNo: "desc" },
    select: { voucherNo: true },
  });

  let nextSequence = 1;
  if (lastVoucher?.voucherNo) {
    const parts = lastVoucher.voucherNo.split("-");
    const lastNum = parseInt(parts[2], 10);
    if (!isNaN(lastNum)) {
      nextSequence = lastNum + 1;
    }
  }

  return `${prefix}${String(nextSequence).padStart(4, "0")}`;
}

/**
 * Generate next sequential IPC number for a subcontractor: IPC-001, IPC-002, etc.
 */
export async function getNextIpcNumber(subContractorId: string): Promise<string> {
  const count = await prisma.paymentCertificate.count({
    where: { subContractorId },
  });

  return `IPC-${String(count + 1).padStart(3, "0")}`;
}

/**
 * Create a new Subcontractor Interim Payment Certificate (Form OF-060)
 */
export async function createSubcontractorIpc(formData: FormData) {
  try {
    await requireModulePermission(undefined, "CONTRACTS", "CREATE", "CON_MANAGE_VARIATIONS");
    const subContractorId = (formData.get("subContractorId") as string)?.trim();
    let certificateNo = (formData.get("certificateNo") as string)?.trim();
    const description = (formData.get("description") as string)?.trim();
    const unit = (formData.get("unit") as string)?.trim() || "LS";
    const rate = Math.max(0, parseFloat((formData.get("rate") as string) || "0"));
    const currentQty = Math.max(0, parseFloat((formData.get("currentQty") as string) || "0"));
    const previousQty = Math.max(0, parseFloat((formData.get("previousQty") as string) || "0"));
    const materialFuelDeduction = Math.max(0, parseFloat((formData.get("materialFuelDeduction") as string) || "0"));
    const otherDeductions = Math.max(0, parseFloat((formData.get("otherDeductions") as string) || "0"));
    const status = (formData.get("status") as string) || "APPROVED";

    if (!subContractorId || !description) {
      return { success: false, message: "Subcontractor and description are required." };
    }

    const subContractor = await prisma.subContractor.findUnique({
      where: { id: subContractorId },
      include: { project: true },
    });

    if (!subContractor) {
      return { success: false, message: "Subcontractor not found." };
    }

    const session = await getServerSession(authOptions);
    const userId = (session?.user as any)?.id;
    if (userId && subContractor.projectId) {
      const accessCheck = await requireProjectTaskAccess(
        userId,
        subContractor.projectId,
        "SUBCONTRACTORS"
      );
      if (!accessCheck.allowed) {
        return {
          success: false,
          message:
            accessCheck.message ||
            "Access Restricted: You are not authorized for Subcontractor Supervision on this project.",
        };
      }
    }

    if (!certificateNo) {
      certificateNo = await getNextIpcNumber(subContractorId);
    }

    // 1. Gross executed work valuation
    const grossAmount = Math.round(currentQty * rate * 100) / 100;

    // 2. Advance payment amortization (20% or custom rate up to remaining unamortized advance)
    const totalAdvance = Number(subContractor.advancePayment || 0);
    const recoveredAdvanceSoFar = Number(subContractor.recoveredAdvance || 0);
    const remainingAdvance = Math.max(0, totalAdvance - recoveredAdvanceSoFar);

    const recoveryRate = Number(subContractor.advanceRecoveryRate || 20.0);
    const advanceDeduction = Math.min(
      Math.round(grossAmount * (recoveryRate / 100) * 100) / 100,
      remainingAdvance
    );

    // 3. 5% FIDIC Retention Guarantee
    const retentionRate = Number(subContractor.retentionRate || 5.0);
    const retentionDeduction = Math.round(grossAmount * (retentionRate / 100) * 100) / 100;

    // 4. Statutory Taxes (VAT 15% Proc. 285/2002, WHT 2% Proc. 979/2016 Art. 92)
    const vatRate = 15.0;
    const vatAmount = Math.round(grossAmount * 0.15 * 100) / 100;

    const whtRate = 2.0;
    const whtAmount = Math.round(grossAmount * 0.02 * 100) / 100;

    // 5. Deductions & Net Payable
    const totalDeductions =
      advanceDeduction +
      retentionDeduction +
      materialFuelDeduction +
      otherDeductions +
      whtAmount;

    const totalGrossWithVat = grossAmount + vatAmount;
    const netPayable = Math.max(0, Math.round((totalGrossWithVat - totalDeductions) * 100) / 100);

    let createdCertId = "";

    await prisma.$transaction(async (tx) => {
      let paymentVoucherId: string | null = null;

      if (status === "APPROVED") {
        // Generate Model PV-01 Payment Voucher in Accounts Payable
        const voucherNo = await generatePaymentVoucherNo();
        const now = new Date();
        const ethDateStr = formatEthiopianDate(now, "short");

        const paymentVoucher = await tx.paymentVoucher.create({
          data: {
            voucherNo,
            voucherDate: now,
            voucherDateEth: `${ethDateStr} ዓ.ም`,
            payeeType: "SUBCONTRACTOR",
            payeeName: subContractor.name,
            payeeTin: subContractor.tinNumber,
            payeeVatNo: subContractor.vatNumber,
            category: "SUBCONTRACT_WORK",
            projectId: subContractor.projectId,
            subContractorId,
            ipcNumber: certificateNo,
            description: `Subcontractor IPC ${certificateNo} - ${subContractor.name} (${subContractor.trade}) - ${description}`,
            grossAmount,
            vatRate,
            vatAmount,
            totalInvoiceAmount: totalGrossWithVat,
            whtRate,
            whtAmount,
            retentionRate,
            retentionAmount: retentionDeduction,
            advanceRecovery: advanceDeduction,
            otherDeductions: materialFuelDeduction + otherDeductions,
            netPayable,
            status: "APPROVED",
            preparedBy: "Senior Site Quantity Surveyor",
            auditedBy: "Project Resident Engineer",
            approvedBy: "General Manager",
          },
        });

        paymentVoucherId = paymentVoucher.id;

        // Update Subcontractor cumulative recovered advance & cumulative retention
        await tx.subContractor.update({
          where: { id: subContractorId },
          data: {
            recoveredAdvance: { increment: advanceDeduction },
            cumulativeRetention: { increment: retentionDeduction },
          },
        });
      }

      // Create PaymentCertificate record
      const cert = await tx.paymentCertificate.create({
        data: {
          subContractorId,
          certificateNo,
          description,
          unit,
          rate,
          previousQty,
          currentQty,
          amount: grossAmount,
          grossAmount,
          advanceDeduction,
          retentionDeduction,
          materialFuelDeduction,
          otherDeductions,
          vatRate,
          vatAmount,
          whtRate,
          whtAmount,
          netPayable,
          status,
          paymentVoucherId,
          items: {
            create: [
              {
                itemNumber: "1",
                description,
                unit,
                rate,
                contractQty: previousQty + currentQty,
                contractAmount: Math.round((previousQty + currentQty) * rate * 100) / 100,
                previousQty,
                previousAmount: Math.round(previousQty * rate * 100) / 100,
                currentQty,
                currentAmount: grossAmount,
                todateQty: previousQty + currentQty,
                todateAmount: Math.round((previousQty + currentQty) * rate * 100) / 100,
                remark: previousQty + currentQty > 0 ? "100.0% Paid" : "-",
              },
            ],
          },
        },
      });

      createdCertId = cert.id;

      // Audit Trail
      await tx.auditLog.create({
        data: {
          action: "CREATE_PAYMENT_CERTIFICATE",
          entity: "PaymentCertificate",
          entityId: cert.id,
          changes: {
            certificateNo,
            subContractorId,
            subContractorName: subContractor.name,
            projectId: subContractor.projectId,
            grossAmount,
            advanceDeduction,
            retentionDeduction,
            materialFuelDeduction,
            vatAmount,
            whtAmount,
            netPayable,
            status,
          },
        },
      });
    });

    if (createdCertId) {
      await startWorkflowForEntity({
        entityType: "PaymentCertificate",
        entityId: createdCertId,
        entityRef: certificateNo,
        entityTitle: `${certificateNo} - ${subContractor.name}`,
        amount: netPayable,
        projectId: subContractor.projectId,
        department: "Contracts & Commercial",
        documentCategory: "SUBCONTRACT_IPC",
      });
    }

    revalidatePath("/contracts/certificates");
    revalidatePath(`/contracts/certificates/${createdCertId}`);
    revalidatePath(`/projects/${subContractor.projectId}/subcontractors`);
    revalidatePath("/finance/payables");
    revalidatePath("/approvals");

    return {
      success: true,
      message: `Interim Payment Certificate ${certificateNo} created successfully!`,
      certificateId: createdCertId,
    };
  } catch (error: any) {
    console.error("Error creating payment certificate:", error);
    return {
      success: false,
      message: error?.message || "Failed to create payment certificate.",
    };
  }
}

/**
 * Update IPC status (e.g. Approve pending certificate)
 */
export async function updateIpcStatus(id: string, newStatus: string) {
  try {
    await requireModulePermission(undefined, "CONTRACTS", "UPDATE", "CON_MANAGE_VARIATIONS");
    const cert = await prisma.paymentCertificate.findUnique({
      where: { id },
      include: { subContractor: true },
    });

    if (!cert) {
      return { success: false, message: "Certificate not found." };
    }

    if (cert.status === newStatus) {
      return { success: true, message: `Status is already ${newStatus}.` };
    }

    const isWorkflowManaged =
      newStatus === "APPROVED" ||
      newStatus === "REJECTED" ||
      newStatus === "REVISION_REQUESTED";

    let workflowCompleted = true;

    if (isWorkflowManaged) {
      const wfAction =
        newStatus === "APPROVED"
          ? "APPROVE"
          : newStatus === "REJECTED"
          ? "REJECT"
          : "RETURN";
      const wfRes = await executeWorkflowAction({
        entityType: "PaymentCertificate",
        entityId: id,
        action: wfAction,
        comments: `Certificate action (${newStatus})`,
      });
      if (!wfRes.success) {
        return {
          success: false,
          message: wfRes.message || "Workflow authorization failed for this certificate.",
        };
      }
      workflowCompleted = Boolean(wfRes.completed);
    }

    await prisma.$transaction(async (tx) => {
      // If moving to APPROVED and no payment voucher exists (only on final workflow stage), generate one
      let paymentVoucherId = cert.paymentVoucherId;

      if (newStatus === "APPROVED" && workflowCompleted && !cert.paymentVoucherId) {
        const voucherNo = await generatePaymentVoucherNo();
        const now = new Date();
        const ethDateStr = formatEthiopianDate(now, "short");

        const pv = await tx.paymentVoucher.create({
          data: {
            voucherNo,
            voucherDate: now,
            voucherDateEth: `${ethDateStr} ዓ.ም`,
            payeeType: "SUBCONTRACTOR",
            payeeName: cert.subContractor.name,
            payeeTin: cert.subContractor.tinNumber,
            payeeVatNo: cert.subContractor.vatNumber,
            category: "SUBCONTRACT_WORK",
            projectId: cert.subContractor.projectId,
            subContractorId: cert.subContractorId,
            ipcNumber: cert.certificateNo,
            description: `Subcontractor IPC ${cert.certificateNo} - ${cert.subContractor.name} - ${cert.description}`,
            grossAmount: cert.grossAmount || cert.amount,
            vatRate: cert.vatRate || 15.0,
            vatAmount: cert.vatAmount || 0,
            totalInvoiceAmount: Number(cert.grossAmount || cert.amount) + Number(cert.vatAmount || 0),
            whtRate: cert.whtRate || 2.0,
            whtAmount: cert.whtAmount || 0,
            retentionRate: 5.0,
            retentionAmount: cert.retentionDeduction || 0,
            advanceRecovery: cert.advanceDeduction || 0,
            otherDeductions: Number(cert.materialFuelDeduction || 0) + Number(cert.otherDeductions || 0),
            netPayable: cert.netPayable || cert.amount,
            status: "APPROVED",
            preparedBy: "Senior Site Quantity Surveyor",
            auditedBy: "Project Resident Engineer",
            approvedBy: "General Manager",
          },
        });

        paymentVoucherId = pv.id;

        // Increment subcontractor advance and retention
        if (cert.advanceDeduction || cert.retentionDeduction) {
          await tx.subContractor.update({
            where: { id: cert.subContractorId },
            data: {
              recoveredAdvance: { increment: cert.advanceDeduction || 0 },
              cumulativeRetention: { increment: cert.retentionDeduction || 0 },
            },
          });
        }
      }

      if (!isWorkflowManaged) {
        await tx.paymentCertificate.update({
          where: { id },
          data: {
            status: newStatus,
            paymentVoucherId,
          },
        });
      } else if (paymentVoucherId !== cert.paymentVoucherId) {
        await tx.paymentCertificate.update({
          where: { id },
          data: { paymentVoucherId },
        });
      }

      await tx.auditLog.create({
        data: {
          action: "UPDATE_PAYMENT_CERTIFICATE_STATUS",
          entity: "PaymentCertificate",
          entityId: id,
          changes: {
            oldStatus: cert.status,
            newStatus: workflowCompleted ? newStatus : "PENDING",
          },
        },
      });
    });

    revalidatePath("/contracts/certificates");
    revalidatePath(`/contracts/certificates/${id}`);
    revalidatePath("/finance/payables");
    revalidatePath("/approvals");

    return {
      success: true,
      message: workflowCompleted
        ? `Certificate status updated to ${newStatus}.`
        : "Current workflow stage approved; awaiting remaining approval stages.",
    };
  } catch (error: any) {
    console.error("Error updating certificate status:", error);
    return { success: false, message: error?.message || "Failed to update status." };
  }
}

/**
 * Delete IPC (if drafted or error)
 */
export async function deleteIpc(id: string) {
  try {
    await requireModulePermission(undefined, "CONTRACTS", "DELETE", "CON_MANAGE_VARIATIONS");
    const cert = await prisma.paymentCertificate.findUnique({
      where: { id },
    });

    if (!cert) {
      return { success: false, message: "Certificate not found." };
    }

    await prisma.$transaction(async (tx) => {
      // Revert advance and retention if it was approved
      if (cert.status === "APPROVED") {
        if (cert.advanceDeduction || cert.retentionDeduction) {
          await tx.subContractor.update({
            where: { id: cert.subContractorId },
            data: {
              recoveredAdvance: { decrement: cert.advanceDeduction || 0 },
              cumulativeRetention: { decrement: cert.retentionDeduction || 0 },
            },
          });
        }
      }

      const voucherIdToDelete = cert.paymentVoucherId;

      await tx.paymentCertificateItem.deleteMany({
        where: { paymentCertificateId: id },
      });

      await tx.paymentCertificate.delete({
        where: { id },
      });

      if (voucherIdToDelete) {
        await tx.paymentVoucher.delete({
          where: { id: voucherIdToDelete },
        });
      }

      await tx.auditLog.create({
        data: {
          action: "DELETE_PAYMENT_CERTIFICATE",
          entity: "PaymentCertificate",
          entityId: id,
          changes: { certificateNo: cert.certificateNo },
        },
      });
    });

    revalidatePath("/contracts/certificates");
    revalidatePath("/finance/payables");

    return { success: true, message: "Certificate deleted successfully." };
  } catch (error: any) {
    console.error("Error deleting certificate:", error);
    return { success: false, message: error?.message || "Failed to delete certificate." };
  }
}

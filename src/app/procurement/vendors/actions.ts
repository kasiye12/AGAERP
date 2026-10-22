"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireModulePermission } from "@/lib/permissions";
import {
  validateFormData,
  RegisterVendorSchema,
  UpdateVendorSchema,
} from "@/lib/validation";

export async function registerVendor(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "PROCUREMENT", "CREATE", "PRC_MANAGE_VENDORS");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const validation = validateFormData(RegisterVendorSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }
    const {
      name,
      contactPerson,
      phone,
      email,
      tinNumber,
      address,
      supplierCode: rawSupplierCode,
      category,
      prequalificationTier,
      taxClearanceExpiry: taxClearanceExpiryRaw,
      status,
    } = validation.data;

    let supplierCode = rawSupplierCode;
    const taxClearanceExpiry = taxClearanceExpiryRaw ? new Date(taxClearanceExpiryRaw) : null;

    if (!supplierCode) {
      const count = await prisma.supplier.count();
      supplierCode = `SUP-${String(count + 1).padStart(3, "0")}`;
    }

    const supplier = await prisma.supplier.create({
      data: {
        supplierCode,
        name,
        contactPerson: contactPerson || null,
        phone: phone || null,
        email: email || null,
        tinNumber: tinNumber || null,
        address: address || null,
        category: category || "GENERAL_SUPPLIES",
        prequalificationTier,
        rating: 4.0,
        taxClearanceExpiry,
        status,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "REGISTER_VENDOR",
        entity: "Supplier",
        entityId: supplier.id,
        changes: {
          supplierCode,
          name,
          contactPerson,
          phone,
          email,
          tinNumber,
          category,
          prequalificationTier,
          taxClearanceExpiry: taxClearanceExpiry ? taxClearanceExpiry.toISOString() : null,
          status,
        },
      },
    });

    revalidatePath("/procurement/vendors");
    revalidatePath("/procurement");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to register vendor." };
  }
}

export async function updateVendor(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "PROCUREMENT", "UPDATE", "PRC_MANAGE_VENDORS");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const validation = validateFormData(UpdateVendorSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }
    const {
      vendorId,
      name,
      contactPerson,
      phone,
      email,
      tinNumber,
      address,
      category,
      prequalificationTier,
      taxClearanceExpiry: taxClearanceExpiryRaw,
      status,
    } = validation.data;

    const taxClearanceExpiry = taxClearanceExpiryRaw ? new Date(taxClearanceExpiryRaw) : null;

    const supplier = await prisma.supplier.update({
      where: { id: vendorId },
      data: {
        name,
        contactPerson: contactPerson || null,
        phone: phone || null,
        email: email || null,
        tinNumber: tinNumber || null,
        address: address || null,
        category: category || "GENERAL_SUPPLIES",
        prequalificationTier,
        taxClearanceExpiry,
        status,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_VENDOR",
        entity: "Supplier",
        entityId: supplier.id,
        changes: {
          supplierCode: supplier.supplierCode,
          name,
          contactPerson,
          phone,
          email,
          tinNumber,
          category,
          prequalificationTier,
          taxClearanceExpiry: taxClearanceExpiry ? taxClearanceExpiry.toISOString() : null,
          status,
        },
      },
    });

    revalidatePath("/procurement/vendors");
    revalidatePath("/procurement");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to update vendor." };
  }
}

export async function toggleVendorStatus(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "PROCUREMENT", "UPDATE", "PRC_MANAGE_VENDORS");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const vendorId = formData.get("vendorId") as string;
    const status = formData.get("status") as string;

    if (!vendorId || !status) {
      return { success: false, message: "Vendor ID and status are required." };
    }

    const prequalificationTier = status === "BLACKLISTED" ? "BLACKLISTED" : "APPROVED";

    const supplier = await prisma.supplier.update({
      where: { id: vendorId },
      data: {
        status,
        prequalificationTier: status === "BLACKLISTED" ? "BLACKLISTED" : undefined,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "TOGGLE_VENDOR_STATUS",
        entity: "Supplier",
        entityId: supplier.id,
        changes: {
          supplierCode: supplier.supplierCode,
          name: supplier.name,
          newStatus: status,
          prequalificationTier,
        },
      },
    });

    revalidatePath("/procurement/vendors");
    revalidatePath("/procurement");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to update vendor status." };
  }
}

export async function submitVendorEvaluation(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "PROCUREMENT", "UPDATE", "PRC_MANAGE_VENDORS");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const supplierId = formData.get("supplierId") as string;
    const evaluatorName = (formData.get("evaluatorName") as string)?.trim() || "Procurement Committee";
    const reviewPeriod = (formData.get("reviewPeriod") as string)?.trim() || "2024-Q3";
    const deliveryScore = Math.max(1, Math.min(5, Number(formData.get("deliveryScore") || 4)));
    const qualityScore = Math.max(1, Math.min(5, Number(formData.get("qualityScore") || 4)));
    const pricingScore = Math.max(1, Math.min(5, Number(formData.get("pricingScore") || 4)));
    const complianceScore = Math.max(1, Math.min(5, Number(formData.get("complianceScore") || 4)));
    const findings = (formData.get("findings") as string)?.trim() || null;
    const evalStatus = (formData.get("status") as string) || "APPROVED";

    if (!supplierId) {
      return { success: false, message: "Supplier identifier is required." };
    }

    // Weighted Score: Delivery (30%), Quality (35%), Pricing (15%), Compliance (20%)
    const weightedScore = Number(
      ((deliveryScore * 0.30) + (qualityScore * 0.35) + (pricingScore * 0.15) + (complianceScore * 0.20)).toFixed(2)
    );

    // Create Evaluation Record
    const evaluation = await prisma.vendorEvaluation.create({
      data: {
        supplierId,
        evaluatorName,
        reviewPeriod,
        deliveryScore,
        qualityScore,
        pricingScore,
        complianceScore,
        overallScore: weightedScore,
        status: evalStatus,
        findings,
      },
    });

    // Recompute supplier overall rating
    const allEvaluations = await prisma.vendorEvaluation.findMany({
      where: { supplierId },
      select: { overallScore: true },
    });

    const avgRating = Number(
      (
        allEvaluations.reduce((acc, ev) => acc + Number(ev.overallScore), 0) /
        allEvaluations.length
      ).toFixed(2)
    );

    // Determine tier recommendation if score is poor
    let updatedTier: string | undefined = undefined;
    if (avgRating < 2.5 && evalStatus === "REJECTED") {
      updatedTier = "UNDER_REVIEW";
    }

    await prisma.supplier.update({
      where: { id: supplierId },
      data: {
        rating: avgRating,
        ...(updatedTier ? { prequalificationTier: updatedTier } : {}),
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "SUBMIT_VENDOR_EVALUATION",
        entity: "VendorEvaluation",
        entityId: evaluation.id,
        changes: {
          supplierId,
          evaluatorName,
          reviewPeriod,
          deliveryScore,
          qualityScore,
          pricingScore,
          complianceScore,
          overallScore: weightedScore,
          newAverageRating: avgRating,
          status: evalStatus,
        },
      },
    });

    const poId = formData.get("poId") as string;
    if (poId) {
      revalidatePath(`/procurement/orders/${poId}`);
    }
    revalidatePath("/procurement/orders");
    revalidatePath("/procurement/vendors");
    revalidatePath("/procurement");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to submit vendor evaluation." };
  }
}

export async function updatePrequalificationTier(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "PROCUREMENT", "UPDATE", "PRC_MANAGE_VENDORS");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const vendorId = formData.get("vendorId") as string;
    const tier = formData.get("tier") as string;
    const rationale = (formData.get("rationale") as string)?.trim() || "Prequalification review update";

    if (!vendorId || !tier) {
      return { success: false, message: "Vendor ID and tier are required." };
    }

    const isBlacklisted = tier === "BLACKLISTED";

    const supplier = await prisma.supplier.update({
      where: { id: vendorId },
      data: {
        prequalificationTier: tier,
        status: isBlacklisted ? "BLACKLISTED" : "ACTIVE",
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_PREQUALIFICATION_TIER",
        entity: "Supplier",
        entityId: supplier.id,
        changes: {
          supplierCode: supplier.supplierCode,
          name: supplier.name,
          newTier: tier,
          newStatus: isBlacklisted ? "BLACKLISTED" : "ACTIVE",
          rationale,
        },
      },
    });

    revalidatePath("/procurement/vendors");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to update prequalification tier." };
  }
}

export async function deleteVendor(vendorId: string): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "PROCUREMENT", "DELETE", "PRC_MANAGE_VENDORS");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    if (!vendorId) {
      return { success: false, message: "Valid Vendor ID is required." };
    }

    const [poCount, voucherCount, quotationCount] = await Promise.all([
      prisma.purchaseOrder.count({ where: { supplierId: vendorId } }),
      prisma.paymentVoucher.count({ where: { supplierId: vendorId } }),
      prisma.quotation.count({ where: { supplierId: vendorId } }),
    ]);

    if (poCount > 0 || voucherCount > 0 || quotationCount > 0) {
      return {
        success: false,
        message: `Cannot delete vendor with linked historical transactions (${poCount} Purchase Orders, ${voucherCount} Payment Vouchers, ${quotationCount} Quotations). Please blacklist or mark the supplier inactive instead.`
      };
    }

    const vendor = await prisma.supplier.findUnique({
      where: { id: vendorId },
      select: { id: true, supplierCode: true, name: true },
    });

    if (!vendor) {
      return { success: false, message: "Vendor not found." };
    }

    await prisma.supplier.delete({
      where: { id: vendorId },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_VENDOR",
        entity: "Supplier",
        entityId: vendorId,
        changes: {
          supplierCode: vendor.supplierCode,
          name: vendor.name,
        },
      },
    });

    revalidatePath("/procurement/vendors");
    revalidatePath("/procurement");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to delete vendor." };
  }
}

export async function deleteVendorEvaluation(evaluationId: string): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "PROCUREMENT", "DELETE", "PRC_MANAGE_VENDORS");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    if (!evaluationId) {
      return { success: false, message: "Valid evaluation ID is required." };
    }

    const evaluation = await prisma.vendorEvaluation.findUnique({
      where: { id: evaluationId },
      select: { id: true, supplierId: true, reviewPeriod: true, overallScore: true },
    });

    if (!evaluation) {
      return { success: false, message: "Vendor evaluation not found." };
    }

    await prisma.vendorEvaluation.delete({
      where: { id: evaluationId },
    });

    // Recompute supplier overall rating
    const remainingEvaluations = await prisma.vendorEvaluation.findMany({
      where: { supplierId: evaluation.supplierId },
      select: { overallScore: true },
    });

    const newAvgRating = remainingEvaluations.length > 0
      ? Number(
          (
            remainingEvaluations.reduce((acc, ev) => acc + Number(ev.overallScore), 0) /
            remainingEvaluations.length
          ).toFixed(2)
        )
      : 4.0;

    await prisma.supplier.update({
      where: { id: evaluation.supplierId },
      data: { rating: newAvgRating },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_VENDOR_EVALUATION",
        entity: "VendorEvaluation",
        entityId: evaluationId,
        changes: {
          supplierId: evaluation.supplierId,
          reviewPeriod: evaluation.reviewPeriod,
          previousScore: evaluation.overallScore,
          newAverageRating: newAvgRating,
        },
      },
    });

    revalidatePath("/procurement/vendors");
    revalidatePath("/procurement/orders");
    revalidatePath("/procurement");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to delete vendor evaluation." };
  }
}



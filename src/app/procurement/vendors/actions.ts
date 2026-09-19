"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function registerVendor(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const name = (formData.get("name") as string)?.trim();
    const contactPerson = (formData.get("contactPerson") as string)?.trim() || null;
    const phone = (formData.get("phone") as string)?.trim() || null;
    const email = (formData.get("email") as string)?.trim() || null;
    const tinNumber = (formData.get("tinNumber") as string)?.trim() || null;
    const address = (formData.get("address") as string)?.trim() || null;
    let supplierCode = (formData.get("supplierCode") as string)?.trim();
    const status = (formData.get("status") as string) || "ACTIVE";

    if (!name) {
      return { success: false, message: "Vendor commercial name is required." };
    }

    if (!supplierCode) {
      const count = await prisma.supplier.count();
      supplierCode = `SUP-${String(count + 1).padStart(3, "0")}`;
    }

    const supplier = await prisma.supplier.create({
      data: {
        supplierCode,
        name,
        contactPerson,
        phone,
        email,
        tinNumber,
        address,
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
    const vendorId = formData.get("vendorId") as string;
    const name = (formData.get("name") as string)?.trim();
    const contactPerson = (formData.get("contactPerson") as string)?.trim() || null;
    const phone = (formData.get("phone") as string)?.trim() || null;
    const email = (formData.get("email") as string)?.trim() || null;
    const tinNumber = (formData.get("tinNumber") as string)?.trim() || null;
    const address = (formData.get("address") as string)?.trim() || null;
    const status = (formData.get("status") as string) || "ACTIVE";

    if (!vendorId || !name) {
      return { success: false, message: "Vendor ID and commercial name are required." };
    }

    const supplier = await prisma.supplier.update({
      where: { id: vendorId },
      data: {
        name,
        contactPerson,
        phone,
        email,
        tinNumber,
        address,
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
    const vendorId = formData.get("vendorId") as string;
    const status = formData.get("status") as string;

    if (!vendorId || !status) {
      return { success: false, message: "Vendor ID and status are required." };
    }

    const supplier = await prisma.supplier.update({
      where: { id: vendorId },
      data: { status },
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

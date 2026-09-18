"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function approveItem(type: string, id: string) {
  try {
    if (type === 'MATERIAL') {
      await prisma.materialRequest.update({
        where: { id },
        data: { status: 'APPROVED' }
      });
    } else if (type === 'LEAVE') {
      await prisma.leaveRequest.update({
        where: { id },
        data: { status: 'APPROVED' }
      });
    } else if (type === 'PO') {
      await prisma.purchaseOrder.update({
        where: { id },
        data: { status: 'APPROVED' }
      });
    } else if (type === 'PAYMENT') {
      await prisma.paymentCertificate.update({
        where: { id },
        data: { status: 'APPROVED' }
      });
    }
    
    revalidatePath("/approvals");
    return { success: true };
  } catch (error) {
    return { success: false, error: "Failed to approve item" };
  }
}

export async function rejectItem(type: string, id: string) {
  try {
    if (type === 'MATERIAL') {
      await prisma.materialRequest.update({
        where: { id },
        data: { status: 'REJECTED' }
      });
    } else if (type === 'LEAVE') {
      await prisma.leaveRequest.update({
        where: { id },
        data: { status: 'REJECTED' }
      });
    } else if (type === 'PO') {
      await prisma.purchaseOrder.update({
        where: { id },
        data: { status: 'REJECTED' }
      });
    } else if (type === 'PAYMENT') {
      await prisma.paymentCertificate.update({
        where: { id },
        data: { status: 'REJECTED' }
      });
    }
    
    revalidatePath("/approvals");
    return { success: true };
  } catch (error) {
    return { success: false, error: "Failed to reject item" };
  }
}

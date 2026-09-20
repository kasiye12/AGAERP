"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function createCertificate(
  projectId: string,
  formData: FormData
): Promise<void> {
  const subContractorId = formData.get("subContractorId") as string;
  const certificateNo = formData.get("certificateNo") as string;
  const description = formData.get("description") as string;
  const unit = (formData.get("unit") as string) || "LS";
  const rate = parseFloat(formData.get("rate") as string) || 0;
  const previousQty = parseFloat(formData.get("previousQty") as string) || 0;
  const currentQty = parseFloat(formData.get("currentQty") as string) || 0;
  const amount = currentQty * rate;

  if (!subContractorId || !certificateNo || !description) {
    throw new Error("Missing required certificate fields.");
  }

  const cert = await prisma.paymentCertificate.create({
    data: {
      subContractorId,
      certificateNo,
      description,
      unit,
      rate,
      previousQty,
      currentQty,
      amount,
      status: "PENDING"
    }
  });

  await prisma.auditLog.create({
    data: {
      action: "CREATE_PAYMENT_CERTIFICATE",
      entity: "PaymentCertificate",
      entityId: cert.id,
      changes: {
        certificateNo,
        subContractorId,
        projectId,
        amount,
        status: "PENDING"
      }
    }
  });

  revalidatePath(`/projects/${projectId}/subcontractors`);
  redirect(`/contracts/certificates/${cert.id}`);
}

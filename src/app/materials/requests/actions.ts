"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

export async function submitRequest(formData: FormData) {
  const session = await getServerSession(authOptions);
  if (!session?.user) throw new Error("Unauthorized");
  
  const projectId = formData.get("projectId") as string;
  const materialId = formData.get("materialId") as string;
  const quantity = parseFloat(formData.get("quantity") as string);
  
  const requestNo = `REQ-${Date.now()}`;
  
  const req = await prisma.materialRequest.create({
    data: {
      requestNo,
      status: "PENDING_PM",
      projectId,
      requestorId: (session.user as any).id,
      items: {
        create: [
          {
            materialId: materialId,
            quantity: quantity
          }
        ]
      }
    }
  });

  await logAudit("CREATE", "MaterialRequest", req.id, (session.user as any).id, { requestNo });
  revalidatePath("/materials/requests");
  redirect("/materials/requests");
}

export async function updateRequestStatus(requestId: string, newStatus: string) {
  const session = await getServerSession(authOptions);
  if (!session?.user) throw new Error("Unauthorized");

  const req = await prisma.materialRequest.update({
    where: { id: requestId },
    data: {
      status: newStatus,
      approverId: (session.user as any).id
    }
  });

  await logAudit("APPROVE", "MaterialRequest", req.id, (session.user as any).id, { newStatus });
  revalidatePath("/materials/requests");
}

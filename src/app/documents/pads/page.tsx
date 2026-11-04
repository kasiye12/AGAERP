import React from "react";
import { prisma } from "@/lib/prisma";
import DigitalPadsClientView from "./DigitalPadsClientView";
import { Metadata } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserDocumentPermissions } from "@/lib/permissions";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";

export const metadata: Metadata = {
  title: "Digital Pads & E-Voucher Studio | AGA ERP",
  description:
    "Paperless institutional stationery: Model 19 SIV, Model 20 SRV, Model 21 ISTV, Model 22 GRV, OF-033, and site vouchers with digital seals.",
};

export const dynamic = "force-dynamic";

export default async function DigitalPadsPage() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  const userPermissions = await getUserDocumentPermissions(userId);

  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "MATERIAL_REQUESTS")
    : null;

  const txWhere = accessibleProjectIds !== null
    ? { OR: [{ projectId: null }, { projectId: { in: accessibleProjectIds } }] }
    : undefined;
  const projectWhere = accessibleProjectIds !== null
    ? { id: { in: accessibleProjectIds } }
    : undefined;

  const [transactions, materials, stores, projects, dailyDeliveryCount] =
    await Promise.all([
      prisma.inventoryTransaction.findMany({
        where: txWhere,
        take: 300,
        orderBy: { date: "desc" },
        include: {
          material: {
            select: {
              id: true,
              name: true,
              code: true,
              uom: true,
            },
          },
          store: {
            select: {
              id: true,
              name: true,
              location: true,
            },
          },
          project: {
            select: {
              id: true,
              code: true,
              name: true,
            },
          },
          issuedBy: {
            select: {
              username: true,
              firstName: true,
              lastName: true,
            },
          },
        },
      }),
      prisma.materialItem.findMany({
        orderBy: { name: "asc" },
        select: {
          id: true,
          code: true,
          name: true,
          uom: true,
          unitCost: true,
        },
      }),
      prisma.store.findMany({
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          location: true,
        },
      }),
      prisma.project.findMany({
        where: projectWhere,
        orderBy: { name: "asc" },
        select: {
          id: true,
          code: true,
          name: true,
        },
      }),
      prisma.dailyDeliveryLog.count().catch(() => 0),
    ]);

  // Format transactions for client view
  const formattedTransactions = transactions.map((t) => ({
    id: t.id,
    voucherType: t.voucherType,
    voucherNo: t.voucherNo,
    date: t.date.toISOString(),
    quantity: Number(t.quantity),
    unitPrice: t.unitPrice ? Number(t.unitPrice) : null,
    remarks: t.remarks,
    status: t.status || "APPROVED",
    material: {
      id: t.material.id,
      name: t.material.name,
      code: t.material.code,
      uom: t.material.uom,
    },
    store: t.store
      ? {
          id: t.store.id,
          name: t.store.name,
          location: t.store.location,
        }
      : null,
    destinationStoreId: t.destinationStoreId || null,
    project: t.project
      ? {
          id: t.project.id,
          code: t.project.code,
          name: t.project.name,
        }
      : null,
    issuedBy: t.issuedBy
      ? {
          username: t.issuedBy.username,
          firstName: t.issuedBy.firstName,
          lastName: t.issuedBy.lastName,
        }
      : null,
  }));

  const formattedMaterials = materials.map((m) => ({
    id: m.id,
    code: m.code,
    name: m.name,
    uom: m.uom,
    unitCost: Number(m.unitCost || 0),
  }));

  return (
    <div className="flex-1 w-full bg-slate-50 min-h-screen">
      <DigitalPadsClientView
        transactions={formattedTransactions}
        materials={formattedMaterials}
        stores={stores}
        projects={projects}
        dailyDeliveryCount={dailyDeliveryCount}
        userPermissions={userPermissions}
      />
    </div>
  );
}

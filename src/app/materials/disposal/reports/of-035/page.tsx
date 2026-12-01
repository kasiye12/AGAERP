import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import {
  OF035DisposalClientView,
  SerializedDisposalRecord,
} from "./OF035DisposalClientView";

export const dynamic = "force-dynamic";

export default async function OF035DisposalReportPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "MATERIAL_TRANSFERS")
    : null;

  const recordWhere =
    accessibleProjectIds !== null
      ? {
          OR: [
            { projectId: null },
            { projectId: { in: accessibleProjectIds } },
          ],
        }
      : {};

  const projectWhere =
    accessibleProjectIds !== null
      ? { id: { in: accessibleProjectIds } }
      : {};

  const [recordsRaw, projects] = await Promise.all([
    prisma.disposalRecord.findMany({
      where: recordWhere,
      include: {
        store: { select: { id: true, name: true, location: true } },
        project: { select: { id: true, code: true, name: true } },
      },
      orderBy: { disposalDate: "desc" },
    }),
    prisma.project.findMany({
      where: projectWhere,
      select: { id: true, code: true, name: true },
      orderBy: { code: "asc" },
    }),
  ]);

  const serializedRecords: SerializedDisposalRecord[] = recordsRaw.map((r) => ({
    id: r.id,
    disposalNo: r.disposalNo,
    formCode: r.formCode || "MODEL MD-01",
    docRef: r.docRef || "OF/AGA/MAT/035",
    issueNo: r.issueNo || "01 • 2026",
    itemCategory: r.itemCategory,
    itemName: r.itemName,
    serialOrPlateNo: r.serialOrPlateNo,
    storeId: r.storeId,
    storeName: r.store?.name || "Central / Head Office Store",
    storeLocation: r.store?.location || null,
    projectId: r.projectId,
    projectCode: r.project?.code || "HO",
    projectName: r.project?.name || "Head Office Pool",
    quantity: Number(r.quantity),
    uom: r.uom || "pcs",
    acquisitionCost: Number(r.acquisitionCost),
    bookValue: Number(r.bookValue),
    conditionReason: r.conditionReason,
    disposalMethod: r.disposalMethod,
    committeeRecommendation: r.committeeRecommendation,
    committeeChairperson: r.committeeChairperson,
    technicalInspector: r.technicalInspector,
    financeRepresentative: r.financeRepresentative,
    internalAuditWitness: r.internalAuditWitness,
    boardApprovalStatus: r.boardApprovalStatus,
    reservePrice: r.reservePrice !== null ? Number(r.reservePrice) : null,
    realizedSalePrice:
      r.realizedSalePrice !== null ? Number(r.realizedSalePrice) : null,
    buyerName: r.buyerName,
    buyerTin: r.buyerTin,
    netDisposalProfitLoss:
      r.netDisposalProfitLoss !== null
        ? Number(r.netDisposalProfitLoss)
        : null,
    stockBalanceDeducted: r.stockBalanceDeducted,
    disposalDate: r.disposalDate.toISOString(),
    executedDate: r.executedDate ? r.executedDate.toISOString() : null,
    securityHash: r.securityHash,
    securityLevel: r.securityLevel,
    remarks: r.remarks,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  }));

  return (
    <OF035DisposalClientView records={serializedRecords} projects={projects} />
  );
}

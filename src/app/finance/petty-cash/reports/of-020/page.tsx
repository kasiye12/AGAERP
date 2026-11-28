import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import {
  OF020ClientView,
  SerializedImprestFloat,
  SerializedPettyCashVoucher,
  SerializedReplenishment,
} from "./OF020ClientView";

export const dynamic = "force-dynamic";

export default async function OF020PettyCashReportPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "VIEW_FINANCIALS")
    : null;

  const projectFilter =
    accessibleProjectIds !== null
      ? { projectId: { in: accessibleProjectIds } }
      : {};

  const voucherFilter =
    accessibleProjectIds !== null
      ? { imprestFloat: { projectId: { in: accessibleProjectIds } } }
      : {};

  const replenishmentFilter =
    accessibleProjectIds !== null
      ? { imprestFloat: { projectId: { in: accessibleProjectIds } } }
      : {};

  const projectWhere =
    accessibleProjectIds !== null ? { id: { in: accessibleProjectIds } } : {};

  const [floatsRaw, vouchersRaw, replenishmentsRaw, projects] =
    await Promise.all([
      prisma.siteImprestFloat.findMany({
        where: projectFilter,
        include: {
          project: {
            select: {
              id: true,
              code: true,
              name: true,
            },
          },
        },
        orderBy: { floatCode: "asc" },
      }),
      prisma.pettyCashVoucher.findMany({
        where: voucherFilter,
        include: {
          imprestFloat: {
            include: {
              project: {
                select: {
                  id: true,
                  code: true,
                  name: true,
                },
              },
            },
          },
          replenishment: {
            select: {
              id: true,
              replenishmentNo: true,
            },
          },
        },
        orderBy: { voucherDate: "desc" },
      }),
      prisma.imprestReplenishment.findMany({
        where: replenishmentFilter,
        include: {
          imprestFloat: {
            include: {
              project: {
                select: {
                  id: true,
                  code: true,
                  name: true,
                },
              },
            },
          },
        },
        orderBy: { requestDate: "desc" },
      }),
      prisma.project.findMany({
        where: projectWhere,
        select: {
          id: true,
          name: true,
          code: true,
        },
        orderBy: { code: "asc" },
      }),
    ]);

  const floats: SerializedImprestFloat[] = floatsRaw.map((f) => ({
    id: f.id,
    floatCode: f.floatCode,
    projectId: f.projectId,
    projectName: f.project.name,
    projectCode: f.project.code,
    custodianName: f.custodianName,
    custodianPhone: f.custodianPhone,
    location: f.location,
    authorizedCeiling: Number(f.authorizedCeiling || 0),
    currentCashBalance: Number(f.currentCashBalance || 0),
    unreplenishedVouchersTotal: Number(f.unreplenishedVouchersTotal || 0),
    lowFloatThreshold: Number(f.lowFloatThreshold || 0),
    bankAccountRef: f.bankAccountRef,
    status: f.status,
    lastReplenishedDate: f.lastReplenishedDate
      ? f.lastReplenishedDate.toISOString()
      : null,
    lastAuditDate: f.lastAuditDate ? f.lastAuditDate.toISOString() : null,
  }));

  const vouchers: SerializedPettyCashVoucher[] = vouchersRaw.map((v) => ({
    id: v.id,
    voucherNo: v.voucherNo,
    docRef: v.docRef,
    imprestFloatId: v.imprestFloatId,
    floatCode: v.imprestFloat.floatCode,
    projectId: v.imprestFloat.projectId,
    projectName: v.imprestFloat.project.name,
    projectCode: v.imprestFloat.project.code,
    voucherDate: v.voucherDate.toISOString(),
    payeeName: v.payeeName,
    category: v.category,
    description: v.description,
    amount: Number(v.amount || 0),
    receiptRef: v.receiptRef,
    paidBy: v.paidBy,
    verifiedBy: v.verifiedBy,
    approvedBy: v.approvedBy,
    status: v.status,
    replenishmentId: v.replenishmentId,
    replenishmentNo: v.replenishment?.replenishmentNo || null,
  }));

  const replenishments: SerializedReplenishment[] = replenishmentsRaw.map((r) => ({
    id: r.id,
    replenishmentNo: r.replenishmentNo,
    docRef: r.docRef,
    imprestFloatId: r.imprestFloatId,
    floatCode: r.imprestFloat.floatCode,
    projectName: r.imprestFloat.project.name,
    projectCode: r.imprestFloat.project.code,
    requestDate: r.requestDate.toISOString(),
    amountRequested: Number(r.amountRequested || 0),
    vouchersCount: r.vouchersCount,
    status: r.status,
    linkedPaymentVoucherNo: r.linkedPaymentVoucherNo,
    disbursementMethod: r.disbursementMethod,
    disbursementDate: r.disbursementDate
      ? r.disbursementDate.toISOString()
      : null,
    requestedBy: r.requestedBy,
    approvedBy: r.approvedBy,
    remarks: r.remarks,
  }));

  return (
    <OF020ClientView
      floats={floats}
      vouchers={vouchers}
      replenishments={replenishments}
      projects={projects}
    />
  );
}

import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import {
  OF028NipClientView,
  SerializedNonInventoryDossier,
} from "./OF028NipClientView";

export const dynamic = "force-dynamic";

export default async function OF028NonInventoryReportPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "VIEW_FINANCIALS")
    : null;

  const paymentWhere =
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

  const [paymentsRaw, projects] = await Promise.all([
    prisma.nonInventoryPayment.findMany({
      where: paymentWhere,
      include: {
        project: { select: { id: true, code: true, name: true } },
        settlements: { orderBy: { settlementDate: "desc" } },
      },
      orderBy: { requestDate: "desc" },
    }),
    prisma.project.findMany({
      where: projectWhere,
      select: { id: true, code: true, name: true },
      orderBy: { code: "asc" },
    }),
  ]);

  const payments: SerializedNonInventoryDossier[] = paymentsRaw.map((p) => ({
    id: p.id,
    requestNo: p.requestNo,
    requestDate: p.requestDate.toISOString(),
    requestDateEth: p.requestDateEth || null,
    category: p.category,
    title: p.title,
    description: p.description,
    payeeType: p.payeeType,
    payeeName: p.payeeName,
    payeeDepartment: p.payeeDepartment || p.department || "General Ops",
    projectId: p.projectId,
    projectCode: p.project?.code || "HO",
    projectName: p.project?.name || "Head Office",
    amount: Number(p.amount),
    vatAmount: Number(p.vatAmount),
    whtAmount: Number(p.whtAmount),
    netPayable: Number(p.netPayable),
    paymentMethod: p.paymentMethod,
    bankName: p.bankName,
    chequeNo: p.chequeNo,
    referenceNo: p.referenceNo || p.chequeNo || "—",
    status: p.status,
    approvalLevel: p.approvalLevel,
    requestedBy: p.requestedBy,
    auditedBy: p.auditedBy,
    approvedBy: p.approvedBy,
    disbursedBy: p.disbursedBy,
    isWorkAdvance: p.isWorkAdvance,
    advanceSettledAmount: Number(p.advanceSettledAmount),
    advanceBalance: Number(p.advanceBalance),
    settlementStatus: p.settlementStatus,
    settlementDueDate: p.settlementDueDate
      ? p.settlementDueDate.toISOString()
      : null,
    glJournalPosted: p.glJournalPosted,
    glJournalRef: p.glJournalRef || "UNPOSTED",
    settlements: p.settlements.map((s) => ({
      id: s.id,
      settlementNo: s.settlementNo,
      settlementDate: s.settlementDate.toISOString(),
      spentAmount: Number(s.spentAmount),
      returnedAmount: Number(s.returnedAmount),
      receiptNumbers: s.receiptNumbers,
      expenseDetails: s.expenseDetails,
      verifiedBy: s.verifiedBy,
      status: s.status,
    })),
  }));

  return <OF028NipClientView payments={payments} projects={projects} />;
}

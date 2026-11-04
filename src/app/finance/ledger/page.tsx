import { prisma } from "@/lib/prisma";
import { LedgerClientView } from "./LedgerClientView";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";

export const dynamic = "force-dynamic";

export default async function LedgerPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "VIEW_FINANCIALS")
    : null;

  const projectWhere = accessibleProjectIds !== null ? { id: { in: accessibleProjectIds } } : undefined;
  const txWhere = accessibleProjectIds !== null
    ? { OR: [{ projectId: null }, { projectId: { in: accessibleProjectIds } }] }
    : undefined;

  const [accounts, projects, recentTransactions] = await Promise.all([
    prisma.account.findMany({
      orderBy: { accountCode: "asc" },
      include: {
        transactions: {
          where: txWhere,
          orderBy: { transactionDate: "desc" },
          take: 10,
        },
      },
    }),
    prisma.project.findMany({
      where: projectWhere,
      select: { id: true, name: true, code: true },
      orderBy: { name: "asc" },
    }),
    prisma.transaction.findMany({
      where: txWhere,
      orderBy: { transactionDate: "desc" },
      include: {
        account: true,
        project: true,
      },
      take: 200,
    }),
  ]);

  const totalAssets = accounts
    .filter((a) => a.type === "ASSET")
    .reduce((sum, a) => sum + Number(a.balance), 0);

  const totalLiabilities = accounts
    .filter((a) => a.type === "LIABILITY")
    .reduce((sum, a) => sum + Number(a.balance), 0);

  const totalEquity = accounts
    .filter((a) => a.type === "EQUITY")
    .reduce((sum, a) => sum + Number(a.balance), 0);

  const totalRevenue = accounts
    .filter((a) => a.type === "REVENUE")
    .reduce((sum, a) => sum + Number(a.balance), 0);

  const totalExpenses = accounts
    .filter((a) => a.type === "EXPENSE")
    .reduce((sum, a) => sum + Number(a.balance), 0);

  const netIncome = totalRevenue - totalExpenses;

  return (
    <div className="max-w-7xl mx-auto pb-16">
      <LedgerClientView
        accounts={accounts}
        projects={projects}
        transactions={recentTransactions}
        totalAssets={totalAssets}
        totalLiabilities={totalLiabilities}
        totalEquity={totalEquity}
        netIncome={netIncome}
      />
    </div>
  );
}

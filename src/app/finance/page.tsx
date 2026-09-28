import { prisma } from "@/lib/prisma";
import { FinanceClientView, AccountData, TransactionData, ProjectData } from "./FinanceClientView";

export const dynamic = "force-dynamic";

export default async function FinancePage() {
  const [rawAccounts, rawTransactions, rawProjects] = await Promise.all([
    prisma.account.findMany({
      orderBy: {
        accountCode: "asc",
      },
    }),
    prisma.transaction.findMany({
      take: 50,
      orderBy: {
        transactionDate: "desc",
      },
      include: {
        account: true,
        project: true,
      },
    }),
    prisma.project.findMany({
      select: { id: true, code: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  // Clean serialization for Client Component boundary
  const accounts: AccountData[] = rawAccounts.map((a) => ({
    id: a.id,
    accountCode: a.accountCode,
    accountName: a.accountName,
    type: a.type,
    balance: Number(a.balance || 0),
  }));

  const transactions: TransactionData[] = rawTransactions.map((t) => ({
    id: t.id,
    transactionDate: t.transactionDate.toISOString(),
    description: t.description,
    type: t.type as "DEBIT" | "CREDIT",
    amount: Number(t.amount || 0),
    accountName: t.account.accountName,
    accountCode: t.account.accountCode,
    projectCode: t.project?.code || null,
  }));

  const projects: ProjectData[] = rawProjects.map((p) => ({
    id: p.id,
    code: p.code,
    name: p.name,
  }));

  const totalAssets = accounts
    .filter((a) => a.type === "ASSET")
    .reduce((sum, a) => sum + a.balance, 0);

  const totalLiabilities = accounts
    .filter((a) => a.type === "LIABILITY")
    .reduce((sum, a) => sum + a.balance, 0);

  const totalEquity = accounts
    .filter((a) => a.type === "EQUITY")
    .reduce((sum, a) => sum + a.balance, 0);

  const totalRevenue = accounts
    .filter((a) => a.type === "REVENUE")
    .reduce((sum, a) => sum + a.balance, 0);

  const totalExpenses = accounts
    .filter((a) => a.type === "EXPENSE")
    .reduce((sum, a) => sum + a.balance, 0);

  const netIncome = totalRevenue - totalExpenses;

  return (
    <div className="max-w-7xl mx-auto pb-16">
      <FinanceClientView
        accounts={accounts}
        transactions={transactions}
        projects={projects}
        totalAssets={totalAssets}
        totalLiabilities={totalLiabilities}
        totalEquity={totalEquity}
        totalRevenue={totalRevenue}
        totalExpenses={totalExpenses}
        netIncome={netIncome}
      />
    </div>
  );
}

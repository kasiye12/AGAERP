import { prisma } from "@/lib/prisma";
import { LedgerClientView } from "./LedgerClientView";

export const dynamic = "force-dynamic";

export default async function LedgerPage() {
  const [accounts, projects] = await Promise.all([
    prisma.account.findMany({
      orderBy: { accountCode: "asc" },
      include: {
        transactions: {
          orderBy: { transactionDate: "desc" },
          take: 10,
        },
      },
    }),
    prisma.project.findMany({
      select: { id: true, name: true, code: true },
      orderBy: { name: "asc" },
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
        totalAssets={totalAssets}
        totalLiabilities={totalLiabilities}
        totalEquity={totalEquity}
        netIncome={netIncome}
      />
    </div>
  );
}

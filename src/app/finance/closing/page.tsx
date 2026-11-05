import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import {
  isClosingAdmin,
  getOrCreateFiscalPeriods,
  getCurrentEthiopianFiscalYear,
} from "@/lib/closingManager";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import { ClosingClientView } from "./ClosingClientView";

export const dynamic = "force-dynamic";

export default async function FiscalClosingPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const isAdmin = await isClosingAdmin(userId);

  const { year: yearParam } = await searchParams;
  const fiscalYear = yearParam?.trim() || getCurrentEthiopianFiscalYear();

  // 1. Fetch fiscal periods for the year
  const periods = await getOrCreateFiscalPeriods(fiscalYear);

  // 2. Fetch all stores with their closing records
  const rawStores = await prisma.store.findMany({
    orderBy: { name: "asc" },
    include: {
      closingRecords: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });

  const stores = rawStores.map((s) => ({
    id: s.id,
    name: s.name,
    location: s.location,
    isFrozenForCount: s.isFrozenForCount,
    frozenAt: s.frozenAt ? s.frozenAt.toISOString() : null,
    frozenBy: s.frozenBy,
    freezeReason: s.freezeReason,
    lastClose: s.closingRecords[0]
      ? {
          id: s.closingRecords[0].id,
          fiscalYear: s.closingRecords[0].fiscalYear,
          periodName: s.closingRecords[0].periodName,
          status: s.closingRecords[0].status,
          bookValueEtb: Number(s.closingRecords[0].bookValueEtb || 0),
          countedValueEtb: Number(s.closingRecords[0].countedValueEtb || 0),
          discrepancyEtb: Number(s.closingRecords[0].discrepancyEtb || 0),
          overageItemsCount: s.closingRecords[0].overageItemsCount,
          shortageItemsCount: s.closingRecords[0].shortageItemsCount,
          committeeChair: s.closingRecords[0].committeeChair,
          internalAuditor: s.closingRecords[0].internalAuditor,
          siteEngineer: s.closingRecords[0].siteEngineer,
          notes: s.closingRecords[0].notes,
        }
      : null,
  }));

  // 3. Financial summary for Year-End Close preview
  const accounts = await prisma.account.findMany();
  const revenueAccounts = accounts.filter((a) => a.type === "REVENUE");
  const expenseAccounts = accounts.filter((a) => a.type === "EXPENSE");

  const totalRevenue = revenueAccounts.reduce((sum, a) => sum + Number(a.balance), 0);
  const totalExpense = expenseAccounts.reduce((sum, a) => sum + Number(a.balance), 0);
  const operatingSurplus = totalRevenue - totalExpense;
  const corporateTax = operatingSurplus > 0 ? operatingSurplus * 0.30 : 0;
  const netProfit = operatingSurplus - corporateTax;

  const ethiopianDateStr = formatEthiopianDate(new Date(), "bilingual");

  const currentUser = {
    name: session.user.name || "System User",
    username: (session.user as any)?.username || "user",
    roleName: (session.user as any)?.role || "User",
  };

  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950 p-6 md:p-8 max-w-7xl mx-auto">
      <ClosingClientView
        fiscalYear={fiscalYear}
        periods={periods}
        stores={stores}
        isAdmin={isAdmin}
        currentUser={currentUser}
        financialSummary={{
          totalRevenue,
          totalExpense,
          operatingSurplus,
          corporateTax,
          netProfit,
        }}
        ethiopianDateStr={ethiopianDateStr}
      />
    </div>
  );
}

import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { ArrowLeft, PlusCircle } from "lucide-react";
import { NewJournalEntryForm } from "./NewJournalEntryForm";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";

export const dynamic = "force-dynamic";

export default async function NewJournalEntryPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "VIEW_FINANCIALS")
    : null;

  const projectWhere: any = { status: "ACTIVE" };
  if (accessibleProjectIds !== null) {
    projectWhere.id = { in: accessibleProjectIds };
  }

  const [accounts, projects] = await Promise.all([
    prisma.account.findMany({
      orderBy: { accountCode: "asc" },
    }),
    prisma.project.findMany({
      where: projectWhere,
      select: { id: true, name: true, code: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const defaultRef = `JV-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`;
  const todayStr = new Date().toISOString().split("T")[0];

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-16">
      <div>
        <Link
          href="/finance/ledger"
          className="inline-flex items-center text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-2"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to General Ledger
        </Link>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <PlusCircle className="w-6 h-6 text-blue-600" />
          Record Journal Entry (JV)
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Post debit or credit adjustments to the Chart of Accounts with automatic balance recalculation under Ethiopian AABE &amp; IFRS standards.
        </p>
      </div>

      <NewJournalEntryForm
        accounts={accounts}
        projects={projects}
        defaultRef={defaultRef}
        todayStr={todayStr}
      />
    </div>
  );
}

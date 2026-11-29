import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { getCompanySettings } from "@/lib/companySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatEthiopianDate } from "@/lib/statutoryTaxes";
import { OF003ClientView, SerializedOF003JVLine, SerializedOF003JVGroup } from "./OF003ClientView";

export const dynamic = "force-dynamic";

interface OF003PageProps {
  searchParams: Promise<{
    ref?: string;
    account?: string;
    project?: string;
    type?: string;
  }>;
}

export default async function OF003JournalVoucherReportPage({ searchParams }: OF003PageProps) {
  const company = await getCompanySettings();
  const params = (await searchParams) || {};

  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "VIEW_FINANCIALS")
    : null;

  const whereClause: any = {};
  if (params.ref) {
    whereClause.reference = params.ref;
  }
  if (params.account && params.account !== "ALL") {
    whereClause.accountId = params.account;
  }
  if (params.project && params.project !== "ALL") {
    whereClause.projectId = params.project;
  }
  if (params.type && params.type !== "ALL") {
    whereClause.type = params.type;
  }
  if (accessibleProjectIds !== null) {
    whereClause.OR = [
      { projectId: null },
      { projectId: { in: accessibleProjectIds } },
    ];
  }

  const [rawTransactions, accounts, projects] = await Promise.all([
    prisma.transaction.findMany({
      where: whereClause,
      orderBy: { transactionDate: "desc" },
      include: {
        account: true,
        project: true,
      },
      take: 500,
    }),
    prisma.account.findMany({
      select: { id: true, accountCode: true, accountName: true, type: true },
      orderBy: { accountCode: "asc" },
    }),
    prisma.project.findMany({
      select: { id: true, code: true, name: true, location: true },
      orderBy: { name: "asc" },
    }),
  ]);

  // Map into serialized lines
  const serializedLines: SerializedOF003JVLine[] = rawTransactions.map((tx) => {
    const amount = Number(tx.amount) || 0;
    const isDebit = tx.type === "DEBIT";

    return {
      id: tx.id,
      reference: tx.reference || "JV-GEN-2026",
      date: formatDeterministicDate(tx.transactionDate),
      dateEth: formatEthiopianDate(tx.transactionDate),
      accountId: tx.accountId,
      accountCode: tx.account.accountCode,
      accountName: tx.account.accountName,
      accountType: tx.account.type,
      projectId: tx.projectId,
      projectName: tx.project?.name || "General Corporate / Head Office",
      projectCode: tx.project?.code || "HO-01",
      description: tx.description,
      type: tx.type,
      amount,
      debit: isDebit ? amount : 0,
      credit: !isDebit ? amount : 0,
    };
  });

  // Group by reference to create cohesive Journal Vouchers
  const groupsMap = new Map<string, SerializedOF003JVLine[]>();
  serializedLines.forEach((line) => {
    const ref = line.reference;
    const existing = groupsMap.get(ref) || [];
    existing.push(line);
    groupsMap.set(ref, existing);
  });

  const serializedGroups: SerializedOF003JVGroup[] = Array.from(groupsMap.entries()).map(
    ([ref, lines]) => {
      const totalDebit = lines.reduce((acc, l) => acc + l.debit, 0);
      const totalCredit = lines.reduce((acc, l) => acc + l.credit, 0);
      const variance = Math.abs(totalDebit - totalCredit);
      const isBalanced = variance < 0.01;

      return {
        reference: ref,
        date: lines[0]?.date || "",
        dateEth: lines[0]?.dateEth || "",
        narration: lines[0]?.description || "Double-entry accounting journal adjustment.",
        totalDebit,
        totalCredit,
        variance,
        isBalanced,
        lineCount: lines.length,
        lines,
      };
    }
  );

  return (
    <OF003ClientView
      company={{
        name: company.companyNameEn || "TNT Construction & Trading",
        nameAmharic: company.companyNameAm || "ቲ ኤን ቲ ኮንስትራክሽንና ትሬዲንግ",
        address: company.address || "Bole Sub-City, Kebele 03/05, Addis Ababa, Ethiopia",
        tin: company.tinNumber || "0004589211",
        vat: company.vatNumber || "1234567890",
        phone: company.phone || "+251-116-63-45-78",
        email: company.email || "finance@tntconstruction.et",
        website: "www.tntconstruction.et",
      }}
      initialLines={serializedLines}
      initialGroups={serializedGroups}
      accounts={accounts}
      projects={projects}
      selectedRef={params.ref || null}
    />
  );
}

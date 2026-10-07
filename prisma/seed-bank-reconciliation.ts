import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Bank Accounts & Bank Reconciliation (Model BR-01)...");

  const projectC = await prisma.project.findFirst({
    where: { code: "MODJO-HW" },
  });

  // 1. Create Bank Accounts
  const cbeAccount = await prisma.bankAccount.upsert({
    where: { accountNumber: "1000012345678" },
    update: {},
    create: {
      accountNumber: "1000012345678",
      bankName: "Commercial Bank of Ethiopia (CBE)",
      branchName: "Finfine Main Branch",
      accountType: "OPERATING",
      currency: "ETB",
      glAccountCode: "1000",
      currentBookBalance: 14247500.00,
      currentBankBalance: 15120450.00,
      status: "ACTIVE",
      signatories: "Ato Solomon Tadesse (CEO) & W/ro Rahel Getachew (CFO)",
    },
  });

  const awashAccount = await prisma.bankAccount.upsert({
    where: { accountNumber: "01304567890100" },
    update: {},
    create: {
      accountNumber: "01304567890100",
      bankName: "Awash Bank",
      branchName: "Bole Medhanialem Branch",
      accountType: "LC_MARGIN",
      currency: "ETB",
      glAccountCode: "1001",
      currentBookBalance: 6800000.00,
      currentBankBalance: 6800000.00,
      status: "ACTIVE",
      signatories: "Ato Solomon Tadesse (CEO) & Ato Dawit Kebede (Commercial Dir.)",
    },
  });

  const dashenAccount = await prisma.bankAccount.upsert({
    where: { accountNumber: "5001239870001" },
    update: {},
    create: {
      accountNumber: "5001239870001",
      bankName: "Dashen Bank",
      branchName: "Stadium Branch",
      accountType: "PAYROLL",
      currency: "ETB",
      glAccountCode: "1002",
      currentBookBalance: 3200000.00,
      currentBankBalance: 3200000.00,
      status: "ACTIVE",
      signatories: "W/ro Rahel Getachew (CFO) & Ato Michael Assefa (HR Head)",
    },
  });

  const boaAccount = await prisma.bankAccount.upsert({
    where: { accountNumber: "0021334455667" },
    update: {},
    create: {
      accountNumber: "0021334455667",
      bankName: "Bank of Abyssinia (BOA)",
      branchName: "Kazanchis Branch",
      accountType: "ESCROW",
      currency: "ETB",
      glAccountCode: "1003",
      currentBookBalance: 8450000.00,
      currentBankBalance: 8450000.00,
      status: "ACTIVE",
      signatories: "Ato Solomon Tadesse (CEO) & Project Director",
      projectId: projectC?.id,
    },
  });

  // 2. Create Bank Reconciliation Statement (Model BR-01) for CBE Account
  const recCbe = await prisma.bankReconciliation.upsert({
    where: { reconciliationNo: "BR-CBE-2026-09" },
    update: {},
    create: {
      reconciliationNo: "BR-CBE-2026-09",
      formCode: "MODEL BR-01",
      docRef: "OF/TNT/FIN/015",
      issueNo: "01 • 2026",
      bankAccountId: cbeAccount.id,
      periodStart: new Date("2026-09-01T00:00:00Z"),
      periodEnd: new Date("2026-09-30T23:59:59Z"),
      periodNameEth: "መስከረም 2017 / Meskerem 2017",
      fiscalYear: "2017 E.C. / 2026 G.C.",
      statementEndingBalance: 15120450.00,
      depositsInTransit: 205000.00,
      outstandingChecks: 1075450.00,
      bankDirectCredits: 5000.00,
      bankDirectDebits: 2500.00,
      bookEndingBalance: 14247500.00,
      adjustedBankBalance: 14250000.00,
      adjustedBookBalance: 14250000.00,
      discrepancy: 0.00,
      status: "BALANCED",
      notes: "Meskerem 2017 E.C. monthly bank reconciliation statement balanced with zero variance. 3 unpresented supplier checks verified against vendor ledger. 1 in-transit AACRA wire verified on CBE internet banking portal on 02/10/2026.",
      preparedBy: "Senait Kassa (Senior Treasury Accountant)",
      verifiedBy: "Yohannes Haile (Internal Audit Inspector)",
      approvedBy: "W/ro Rahel Getachew (Finance & Commercial Director)",
      approvedDate: new Date("2026-10-02T10:30:00Z"),
      items: {
        create: [
          {
            itemType: "OUTSTANDING_CHECK",
            itemDate: new Date("2026-09-24T00:00:00Z"),
            itemDateEth: "14/01/2017 ዓ.ም",
            reference: "CHQ-778901",
            payeeOrPayer: "Muger Cement Enterprise (Cement Supply)",
            amount: 450000.00,
            status: "OUTSTANDING",
            notes: "Cheque issued for 1,000 quintals OPC cement batch.",
          },
          {
            itemType: "OUTSTANDING_CHECK",
            itemDate: new Date("2026-09-27T00:00:00Z"),
            itemDateEth: "17/01/2017 ዓ.ም",
            reference: "CPO-009124",
            payeeOrPayer: "National Oil Ethiopia (NOC) (Bulk Diesel Delivery)",
            amount: 285450.00,
            status: "OUTSTANDING",
            notes: "CPO security for Modjo fuel bowser replenishment.",
          },
          {
            itemType: "OUTSTANDING_CHECK",
            itemDate: new Date("2026-09-29T00:00:00Z"),
            itemDateEth: "19/01/2017 ዓ.ም",
            reference: "CHQ-778905",
            payeeOrPayer: "Abay Energy & Electro-Mechanical Subcontractor",
            amount: 340000.00,
            status: "OUTSTANDING",
            notes: "Subcontractor IPC No. 04 net payment certified.",
          },
          {
            itemType: "DEPOSIT_IN_TRANSIT",
            itemDate: new Date("2026-09-30T00:00:00Z"),
            itemDateEth: "20/01/2017 ዓ.ም",
            reference: "CRV-2026-0003",
            payeeOrPayer: "Addis Ababa City Roads Authority (AACRA)",
            amount: 205000.00,
            status: "OUTSTANDING",
            notes: "Direct bank wire deposit in transit from NBE clearing switch.",
          },
          {
            itemType: "DIRECT_CREDIT",
            itemDate: new Date("2026-09-30T00:00:00Z"),
            itemDateEth: "20/01/2017 ዓ.ም",
            reference: "CBE-INT-SEP",
            payeeOrPayer: "Commercial Bank of Ethiopia",
            amount: 5000.00,
            status: "CLEARED",
            clearedDate: new Date("2026-09-30T00:00:00Z"),
            notes: "Interest credited on 30-day operating deposit.",
          },
          {
            itemType: "BANK_CHARGE",
            itemDate: new Date("2026-09-30T00:00:00Z"),
            itemDateEth: "20/01/2017 ዓ.ም",
            reference: "CBE-COMM-SEP",
            payeeOrPayer: "Commercial Bank of Ethiopia",
            amount: 2500.00,
            status: "CLEARED",
            clearedDate: new Date("2026-09-30T00:00:00Z"),
            notes: "Monthly account ledger maintenance & SMS banking fees.",
          },
        ],
      },
    },
  });

  console.log("Seeded Bank Accounts:", [cbeAccount.accountNumber, awashAccount.accountNumber, dashenAccount.accountNumber, boaAccount.accountNumber]);
  console.log("Seeded Bank Reconciliation:", recCbe.reconciliationNo);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

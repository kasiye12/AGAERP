import { prisma } from "../src/lib/prisma";

async function main() {
  console.log("Seeding canonical Accounts Receivable & Cash Receipt Vouchers (Models CR-01 & RV-01)...");

  const eraContract = await prisma.contract.findFirst({
    where: { contractNo: "CON-2023-001" },
  });

  const aacraContract = await prisma.contract.findFirst({
    where: { contractNo: "CON-2024-002" },
  });

  if (eraContract && eraContract.projectId) {
    // 1. Fully Settled Invoice (INV/2026/0001)
    const inv1 = await prisma.clientInvoice.upsert({
      where: { invoiceNo: "INV/2026/0001" },
      update: {},
      create: {
        invoiceNo: "INV/2026/0001",
        formCode: "MODEL CR-01",
        docRef: "OF/TNT/FIN/012",
        issueNo: "02 • 2026",
        contractId: eraContract.id,
        projectId: eraContract.projectId,
        clientName: "Ethiopian Roads Authority (ERA)",
        clientTin: "0001847291",
        clientVatNo: "VAT-847291",
        billingPeriod: "Hamle 2016 / July 2026",
        ipcNumber: "ERA-IPC-008",
        title: "Interim Payment Certificate No. 08 - Awash Bridge Superstructure & Deck Slab Casting",
        description: "Certified payment application for executed works under Section 4 (Bridge Deck, Approach Slabs & Guardrails) as verified by Resident Engineer and ERA District Directorate.",
        grossValuation: 18500000.0,
        advanceAmortization: 3700000.0,
        retentionWithheld: 925000.0,
        otherDeductions: 0.0,
        vatRate: 15.0,
        vatAmount: 2775000.0,
        whtRate: 2.0,
        whtAmount: 370000.0,
        totalInvoiceAmount: 16650000.0,
        netAmountBilled: 16280000.0,
        paidAmount: 16280000.0,
        balanceDue: 0.0,
        issueDate: new Date("2026-07-28"),
        issueDateEth: "21/11/2016 ዓ.ም",
        dueDate: new Date("2026-08-28"),
        status: "PAID",
        certifiedByClient: true,
        clientCertDate: new Date("2026-08-10"),
        clientCertRef: "ERA/CENTRAL/2026/189",
        remarks: "Fully settled via CBE Main Branch RTGS transfer. WHT credit slip received.",
        preparedBy: "Senior Commercial Billing QS (Dawit M.)",
        approvedBy: "Finance & Commercial Director (Kassahun M.)",
      },
    });

    // Linked CRV for Invoice 1
    await prisma.cashReceiptVoucher.upsert({
      where: { receiptNo: "CRV-2026-0001" },
      update: {},
      create: {
        receiptNo: "CRV-2026-0001",
        formCode: "MODEL RV-01",
        docRef: "OF/TNT/FIN/014",
        receiptDate: new Date("2026-08-25"),
        receiptDateEth: "19/12/2016 ዓ.ም",
        clientInvoiceId: inv1.id,
        contractId: eraContract.id,
        projectId: eraContract.projectId,
        receivedFrom: "Ethiopian Roads Authority (ERA)",
        payerTin: "0001847291",
        amount: 15910000.0,
        clientWhtDeducted: 370000.0,
        whtReceiptNo: "WHT-ERA-2016-8812",
        totalCreditSettled: 16280000.0,
        paymentMethod: "BANK_TRANSFER",
        bankName: "Commercial Bank of Ethiopia (CBE)",
        bankBranch: "Addis Ababa Main Branch",
        accountNumber: "1000018472910",
        transactionRef: "RTGS-CBE-20260825-9921",
        description: "Direct bank credit received from Ministry of Finance on behalf of ERA for Awash Bridge IPC-008.",
        status: "APPROVED",
        glJournalPosted: true,
        glJournalRef: "JV-2026-0182",
        cashier: "Main Treasury Cashier (Senait K.)",
        auditedBy: "Internal Audit Manager (Binyam Z.)",
        approvedBy: "Chief Financial Officer (Kassahun M.)",
      },
    });

    // 2. Partially Collected Invoice (INV/2026/0002)
    const inv2 = await prisma.clientInvoice.upsert({
      where: { invoiceNo: "INV/2026/0002" },
      update: {},
      create: {
        invoiceNo: "INV/2026/0002",
        formCode: "MODEL CR-01",
        docRef: "OF/TNT/FIN/012",
        issueNo: "02 • 2026",
        contractId: eraContract.id,
        projectId: eraContract.projectId,
        clientName: "Ethiopian Roads Authority (ERA)",
        clientTin: "0001847291",
        clientVatNo: "VAT-847291",
        billingPeriod: "Nehase 2016 / Aug 2026",
        ipcNumber: "ERA-IPC-009",
        title: "Interim Payment Certificate No. 09 - Awash Bridge Approach Roads & Asphalt Surfacing",
        description: "Billing for executed asphalt wearing course, river protection gabions, and bridge expansion joints installation.",
        grossValuation: 22000000.0,
        advanceAmortization: 4400000.0,
        retentionWithheld: 1100000.0,
        otherDeductions: 0.0,
        vatRate: 15.0,
        vatAmount: 3300000.0,
        whtRate: 2.0,
        whtAmount: 440000.0,
        totalInvoiceAmount: 19800000.0,
        netAmountBilled: 19360000.0,
        paidAmount: 10000000.0,
        balanceDue: 9360000.0,
        issueDate: new Date("2026-08-30"),
        issueDateEth: "24/12/2016 ዓ.ም",
        dueDate: new Date("2026-09-30"),
        status: "PARTIALLY_COLLECTED",
        certifiedByClient: true,
        clientCertDate: new Date("2026-09-12"),
        clientCertRef: "ERA/CENTRAL/2026/241",
        remarks: "First installment of 10,000,000 ETB collected via Awash Bank; remaining 9,360,000 ETB pending treasury release.",
        preparedBy: "Senior Commercial Billing QS (Dawit M.)",
        approvedBy: "Finance & Commercial Director (Kassahun M.)",
      },
    });

    // Linked Partial CRV for Invoice 2
    await prisma.cashReceiptVoucher.upsert({
      where: { receiptNo: "CRV-2026-0002" },
      update: {},
      create: {
        receiptNo: "CRV-2026-0002",
        formCode: "MODEL RV-01",
        docRef: "OF/TNT/FIN/014",
        receiptDate: new Date("2026-09-22"),
        receiptDateEth: "12/01/2017 ዓ.ም",
        clientInvoiceId: inv2.id,
        contractId: eraContract.id,
        projectId: eraContract.projectId,
        receivedFrom: "Ethiopian Roads Authority (ERA)",
        payerTin: "0001847291",
        amount: 9800000.0,
        clientWhtDeducted: 200000.0,
        whtReceiptNo: "WHT-ERA-2017-0094",
        totalCreditSettled: 10000000.0,
        paymentMethod: "BANK_TRANSFER",
        bankName: "Awash International Bank",
        bankBranch: "Bole Medhanialem Branch",
        accountNumber: "0132049182300",
        transactionRef: "AIB-TRF-20260922-4412",
        description: "Partial settlement installment against Client IPC-009 for Awash Bridge Project.",
        status: "APPROVED",
        glJournalPosted: true,
        glJournalRef: "JV-2026-0214",
        cashier: "Main Treasury Cashier (Senait K.)",
        auditedBy: "Internal Audit Manager (Binyam Z.)",
        approvedBy: "Chief Financial Officer (Kassahun M.)",
      },
    });

    console.log("Seeded ERA Client Invoices & Cash Receipts.");
  }

  if (aacraContract && aacraContract.projectId) {
    // 3. Outstanding Client Certified Invoice (INV/2026/0003)
    await prisma.clientInvoice.upsert({
      where: { invoiceNo: "INV/2026/0003" },
      update: {},
      create: {
        invoiceNo: "INV/2026/0003",
        formCode: "MODEL CR-01",
        docRef: "OF/TNT/FIN/012",
        issueNo: "02 • 2026",
        contractId: aacraContract.id,
        projectId: aacraContract.projectId,
        clientName: "Addis Ababa City Roads Authority (AACRA)",
        clientTin: "0004918274",
        clientVatNo: "VAT-491827",
        billingPeriod: "Meskerem 2017 / Sep 2026",
        ipcNumber: "AACRA-IPC-005",
        title: "Interim Payment Certificate No. 05 - Bole Road Corridor Widening & BRT Dedicated Lanes",
        description: "Valuation of executed mass concrete retaining walls, subbase stabilization, asphalt binder course, and utility relocation along Bole corridor.",
        grossValuation: 34000000.0,
        advanceAmortization: 6800000.0,
        retentionWithheld: 1700000.0,
        otherDeductions: 0.0,
        vatRate: 15.0,
        vatAmount: 5100000.0,
        whtRate: 2.0,
        whtAmount: 680000.0,
        totalInvoiceAmount: 30600000.0,
        netAmountBilled: 29920000.0,
        paidAmount: 0.0,
        balanceDue: 29920000.0,
        issueDate: new Date("2026-09-25"),
        issueDateEth: "15/01/2017 ዓ.ም",
        dueDate: new Date("2026-10-25"),
        status: "CLIENT_CERTIFIED",
        certifiedByClient: true,
        clientCertDate: new Date("2026-10-02"),
        clientCertRef: "AACRA/FIN/2026/410",
        remarks: "Approved by Resident Consultant Eng. Solomon T. Payment processing initiated with City Treasury.",
        preparedBy: "Senior Commercial Billing QS (Dawit M.)",
        approvedBy: "Finance & Commercial Director (Kassahun M.)",
      },
    });

    console.log("Seeded AACRA Client Invoice.");
  }

  console.log("Accounts Receivable & Cash Receipt Vouchers seeded successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

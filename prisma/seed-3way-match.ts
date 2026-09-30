import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding canonical Three-Way Matched Payment Voucher & Withholding Receipt...");

  const po = await prisma.purchaseOrder.findUnique({
    where: { poNumber: "PO-2026-0001" },
    include: {
      supplier: true,
      project: true,
      lines: { include: { material: true } },
      inventoryTransactions: { where: { voucherType: "GRN" } },
    },
  });

  if (!po) {
    console.error("PO-2026-0001 not found! Please run seed-p2p-workflow.ts first.");
    return;
  }

  // Calculate delivered value from the 2 Model 19 GRNs:
  // GRN 1: 600 Qtl Cement @ 1,220 ETB = 732,000 ETB
  // GRN 2: 150 Pcs Rebar @ 4,750 ETB = 712,500 ETB
  // Gross Delivered Base = 1,444,500 ETB
  // VAT 15% = 216,675 ETB
  // Gross Invoiced = 1,661,175 ETB
  // 2% WHT on Goods (Proc. 979/2016 Art. 92) = 28,890 ETB
  // Net Payable to Dangote = 1,632,285 ETB
  const grossAmount = 1444500.0;
  const vatRate = 15.0;
  const vatAmount = (grossAmount * vatRate) / 100; // 216,675.00
  const totalInvoiceAmount = grossAmount + vatAmount; // 1,661,175.00
  const whtRate = 2.0;
  const whtAmount = (grossAmount * whtRate) / 100; // 28,890.00
  const netPayable = totalInvoiceAmount - whtAmount; // 1,632,285.00

  const voucher = await prisma.paymentVoucher.upsert({
    where: { voucherNo: "PV-2026-0001" },
    update: {
      purchaseOrderId: po.id,
      poNumber: po.poNumber,
      grossAmount,
      vatRate,
      vatAmount,
      totalInvoiceAmount,
      whtRate,
      whtAmount,
      netPayable,
      status: "APPROVED",
    },
    create: {
      voucherNo: "PV-2026-0001",
      voucherDate: new Date("2026-09-24T10:00:00Z"),
      voucherDateEth: "14/01/2019 ዓ.ም",
      payeeType: "SUPPLIER",
      payeeName: po.supplier.name,
      payeeNameAmharic: "ዳንጎቴ ሲሚንቶ ኢትዮጵያ ኃ/የተ/የግ/ማ",
      payeeTin: po.supplier.tinNumber,
      payeeVatNo: "VAT-89120412",
      bankName: "Commercial Bank of Ethiopia",
      bankAccountNo: "1000192840192",
      paymentMethod: "BANK_TRANSFER",
      checkOrReferenceNo: "CBE-FT-2026-99201",
      projectId: po.projectId,
      supplierId: po.supplierId,
      purchaseOrderId: po.id,
      poNumber: po.poNumber,
      invoiceRef: "INV-DNG-2026-0081",
      description:
        "Three-way matched disbursement for Batch-1 supply of 600 Qtl OPC 42.5N Cement and 150 Pcs Grade 60 Rebar delivered under Waybill WB-DNG-2026-9812 to Awash Bridge Site Store. Verified with GRN-2026-0001 & GRN-2026-0002.",
      category: "MATERIAL_SUPPLY",
      grossAmount,
      vatRate,
      vatAmount,
      totalInvoiceAmount,
      whtRate,
      whtAmount,
      whtReceiptNo: "WHT-2026-0001",
      retentionRate: 0,
      retentionAmount: 0,
      advanceRecovery: 0,
      otherDeductions: 0,
      netPayable,
      currency: "ETB",
      status: "APPROVED",
      preparedBy: "Ato Yared Tesfaye (Senior Cost Accountant)",
      auditedBy: "W/ro Selamawit Desta (Internal Audit Directorate)",
      approvedBy: "Ato Berhanu Wolde (Finance Director)",
      remarks:
        "Three-Way Match Verified (PO-2026-0001 <-> GRN Model 19 <-> Tax Invoice INV-DNG-2026-0081). Lab compressive test 42.8 MPa passed.",
      withholdingReceipt: {
        create: {
          receiptNo: "WHT-2026-0001",
          receiptDate: new Date("2026-09-24T10:00:00Z"),
          receiptDateEth: "14/01/2019 ዓ.ም",
          withholdingAgentName: "TNT Construction & Trading",
          withholdingAgentTin: "0004589211",
          payeeName: po.supplier.name,
          payeeNameAmharic: "ዳንጎቴ ሲሚንቶ ኢትዮጵያ ኃ/የተ/የግ/ማ",
          payeeTin: po.supplier.tinNumber,
          taxReason: "SUPPLY_OF_GOODS",
          statutoryArticle: "Proclamation No. 979/2016 Art. 92(1)",
          grossBase: grossAmount,
          taxRate: whtRate,
          taxWithheld: whtAmount,
          remittedToMoREV: false,
          certifiedBy: "Ato Yared Tesfaye (Withholding Agent Officer)",
        },
      },
    },
    include: {
      withholdingReceipt: true,
    },
  });

  console.log(`Canonical 3-Way Matched Payment Voucher Created:`);
  console.log(`  - Voucher No: ${voucher.voucherNo} (${voucher.status})`);
  console.log(`  - Linked PO:  ${voucher.poNumber}`);
  console.log(`  - Invoice Ref: ${voucher.invoiceRef}`);
  console.log(`  - Gross Base: ETB ${voucher.grossAmount}`);
  console.log(`  - VAT 15%:    ETB ${voucher.vatAmount}`);
  console.log(`  - Total Inv:  ETB ${voucher.totalInvoiceAmount}`);
  console.log(`  - 2% WHT:     ETB ${voucher.whtAmount} (Receipt: ${voucher.withholdingReceipt?.receiptNo})`);
  console.log(`  - Net Disbursement: ETB ${voucher.netPayable}`);
}

main()
  .catch((e) => {
    console.error("Error seeding 3-way matched voucher:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

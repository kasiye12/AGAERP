import { PrismaClient } from "@prisma/client";
import {
  calculatePaymentVoucherFinancials,
  generatePaymentVoucherNumber,
  generateWithholdingReceiptNumber,
} from "../src/lib/statutoryPayables";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding canonical Model PV-01 Payment Vouchers & Model WHT-01 Withholding Tax Receipts...");

  const projects = await prisma.project.findMany();
  const suppliers = await prisma.supplier.findMany();
  const subcontractors = await prisma.subContractor.findMany();

  const projAwash = projects.find((p) => p.name.includes("Awash")) || projects[0];
  const projBole = projects.find((p) => p.name.includes("Bole")) || projects[1] || projects[0];

  const sup1 = suppliers[0];
  const sub1 = subcontractors[0];

  // Case 1: High-Tensile Steel Rebar Supply with 2% Withholding Tax & 15% VAT (Disbursed & Posted to GL)
  const calc1 = calculatePaymentVoucherFinancials({
    grossAmount: 1250000.0,
    category: "MATERIAL_SUPPLY",
    applyVat: true,
    payeeTin: sup1?.tinNumber || "0018942109",
    retentionRate: 0,
  });

  const voucher1 = await prisma.paymentVoucher.upsert({
    where: { voucherNo: "PV-2024-0001" },
    update: {},
    create: {
      voucherNo: "PV-2024-0001",
      voucherDate: new Date("2024-08-18T10:00:00Z"),
      voucherDateEth: "12/12/2016 ዓ.ም",
      payeeType: "SUPPLIER",
      payeeName: sup1?.name || "Ethiopian Steel Profiling Enterprise",
      payeeNameAmharic: "የኢትዮጵያ ስቲል ፕሮፋይሊንግ ኢንተርፕራይዝ",
      payeeTin: sup1?.tinNumber || "0018942109",
      payeeVatNo: "VAT-481902",
      bankName: "Commercial Bank of Ethiopia",
      bankAccountNo: "1000281904128",
      paymentMethod: "BANK_TRANSFER",
      checkOrReferenceNo: "CBE-FT-2024-81902",
      projectId: projAwash?.id || null,
      supplierId: sup1?.id || null,
      invoiceRef: "INV-ST-2024-419",
      poNumber: "PO-2024-0012",
      description: "Supply and on-site delivery of 35.8 Tons high-tensile Grade 60 deformed rebar (Ø20mm and Ø24mm) for Awash River Bridge Pier 3",
      category: "MATERIAL_SUPPLY",
      grossAmount: calc1.grossAmount,
      vatRate: calc1.vatRate,
      vatAmount: calc1.vatAmount,
      totalInvoiceAmount: calc1.totalInvoiceAmount,
      whtRate: calc1.whtRate,
      whtAmount: calc1.whtAmount,
      whtReceiptNo: "WHT-2024-0001",
      retentionRate: calc1.retentionRate,
      retentionAmount: calc1.retentionAmount,
      advanceRecovery: 0,
      otherDeductions: 0,
      netPayable: calc1.netPayable,
      currency: "ETB",
      status: "DISBURSED",
      preparedBy: "Ato Michael Tadesse (Cost Accountant)",
      auditedBy: "W/ro Selamawit Bekele (Internal Audit Lead)",
      approvedBy: "Eng. Hailemariam Assefa (Project Director)",
      disbursedBy: "Ato Daniel Girma (Senior Cashier)",
      disbursedAt: new Date("2024-08-20T14:30:00Z"),
      glJournalPosted: true,
      glJournalRef: "JV-PV-2024-0001",
      remarks: "Full 3-way match verified with Goods Receiving Note GRN-2024-0114 and ASTM mill test certificate.",
      withholdingReceipt: {
        create: {
          receiptNo: "WHT-2024-0001",
          receiptDate: new Date("2024-08-18T10:00:00Z"),
          receiptDateEth: "12/12/2016 ዓ.ም",
          withholdingAgentName: "TNT Construction & Trading",
          withholdingAgentTin: "0004589211",
          payeeName: sup1?.name || "Ethiopian Steel Profiling Enterprise",
          payeeNameAmharic: "የኢትዮጵያ ስቲል ፕሮፋይሊንግ ኢንተርፕራይዝ",
          payeeTin: sup1?.tinNumber || "0018942109",
          taxReason: "SUPPLY_OF_GOODS",
          statutoryArticle: "Proclamation No. 979/2016 Art. 92(1)",
          grossBase: calc1.grossAmount,
          taxRate: calc1.whtRate,
          taxWithheld: calc1.whtAmount,
          remittedToMoREV: true,
          remittanceDate: new Date("2024-09-15T00:00:00Z"),
          morevBatchRef: "MoREV-DECLARATION-2016-Q4-081",
          certifiedBy: "Ato Michael Tadesse",
        },
      },
    },
  });

  // Case 2: Structural Subcontract Works with 2% Withholding & 5% Contractual Retention (Approved)
  const calc2 = calculatePaymentVoucherFinancials({
    grossAmount: 840000.0,
    category: "SUBCONTRACT_WORK",
    applyVat: true,
    payeeTin: sub1?.tinNumber || "0021495811",
    retentionRate: 5.0,
  });

  const voucher2 = await prisma.paymentVoucher.upsert({
    where: { voucherNo: "PV-2024-0002" },
    update: {},
    create: {
      voucherNo: "PV-2024-0002",
      voucherDate: new Date("2024-09-02T11:30:00Z"),
      voucherDateEth: "27/12/2016 ዓ.ም",
      payeeType: "SUBCONTRACTOR",
      payeeName: sub1?.name || "Biftu Construction & Electromechanical",
      payeeNameAmharic: "ቢፍቱ ኮንስትራክሽን እና ኤሌክትሮመካኒካል",
      payeeTin: sub1?.tinNumber || "0021495811",
      payeeVatNo: "VAT-319081",
      bankName: "Awash Bank",
      bankAccountNo: "01320491820400",
      paymentMethod: "BANK_TRANSFER",
      checkOrReferenceNo: "AWASH-EFT-991204",
      projectId: projBole?.id || null,
      subContractorId: sub1?.id || null,
      ipcNumber: "IPC-009",
      description: "Subcontract Interim Payment Certificate No. 009 for Cast-in-Situ Reinforced Box Culvert drainage works Ch 04+200 to 04+380",
      category: "SUBCONTRACT_WORK",
      grossAmount: calc2.grossAmount,
      vatRate: calc2.vatRate,
      vatAmount: calc2.vatAmount,
      totalInvoiceAmount: calc2.totalInvoiceAmount,
      whtRate: calc2.whtRate,
      whtAmount: calc2.whtAmount,
      whtReceiptNo: "WHT-2024-0002",
      retentionRate: calc2.retentionRate,
      retentionAmount: calc2.retentionAmount,
      advanceRecovery: 0,
      otherDeductions: 0,
      netPayable: calc2.netPayable,
      currency: "ETB",
      status: "APPROVED",
      preparedBy: "Eng. Samuel Kebede (Resident Engineer)",
      auditedBy: "W/ro Selamawit Bekele (Internal Audit Lead)",
      approvedBy: "Ato Yonas Tesfaye (Operations VP)",
      remarks: "5% Retention guarantee deducted under FIDIC Red Book Clause 14.9. Ready for disbursement.",
      withholdingReceipt: {
        create: {
          receiptNo: "WHT-2024-0002",
          receiptDate: new Date("2024-09-02T11:30:00Z"),
          receiptDateEth: "27/12/2016 ዓ.ም",
          withholdingAgentName: "TNT Construction & Trading",
          withholdingAgentTin: "0004589211",
          payeeName: sub1?.name || "Biftu Construction & Electromechanical",
          payeeNameAmharic: "ቢፍቱ ኮንስትራክሽን እና ኤሌክትሮመካኒካል",
          payeeTin: sub1?.tinNumber || "0021495811",
          taxReason: "SUPPLY_OF_SERVICES",
          statutoryArticle: "Proclamation No. 979/2016 Art. 92(1)",
          grossBase: calc2.grossAmount,
          taxRate: calc2.whtRate,
          taxWithheld: calc2.whtAmount,
          remittedToMoREV: false,
          certifiedBy: "Eng. Samuel Kebede",
        },
      },
    },
  });

  // Case 3: Emergency Site Hydraulic Hose Fabrication without TIN (30% Punitive Withholding - Audited)
  const calc3 = calculatePaymentVoucherFinancials({
    grossAmount: 65000.0,
    category: "EQUIPMENT_RENTAL",
    applyVat: false, // Artisan is non-VAT
    payeeTin: null, // No TIN
    retentionRate: 0,
  });

  const voucher3 = await prisma.paymentVoucher.upsert({
    where: { voucherNo: "PV-2024-0003" },
    update: {},
    create: {
      voucherNo: "PV-2024-0003",
      voucherDate: new Date("2024-09-14T09:15:00Z"),
      voucherDateEth: "04/01/2017 ዓ.ም",
      payeeType: "OTHER",
      payeeName: "Mulugeta Worku (Site Hydraulic Specialist)",
      payeeNameAmharic: "ሙሉጌታ ወርቁ",
      payeeTin: null,
      payeeVatNo: null,
      bankName: "Commercial Bank of Ethiopia",
      bankAccountNo: "1000391204918",
      paymentMethod: "CHECK",
      checkOrReferenceNo: "CHQ-449102",
      projectId: projAwash?.id || null,
      invoiceRef: "CASH-RCPT-819",
      description: "Emergency high-pressure 4-spiral hydraulic hose crimping and cylinder seal overhaul for CAT 320D Excavator EX-04",
      category: "EQUIPMENT_RENTAL",
      grossAmount: calc3.grossAmount,
      vatRate: calc3.vatRate,
      vatAmount: calc3.vatAmount,
      totalInvoiceAmount: calc3.totalInvoiceAmount,
      whtRate: calc3.whtRate,
      whtAmount: calc3.whtAmount,
      whtReceiptNo: "WHT-2024-0003",
      retentionRate: 0,
      retentionAmount: 0,
      advanceRecovery: 0,
      otherDeductions: 0,
      netPayable: calc3.netPayable,
      currency: "ETB",
      status: "AUDITED",
      preparedBy: "Ato Michael Tadesse (Cost Accountant)",
      auditedBy: "W/ro Selamawit Bekele (Internal Audit Lead)",
      remarks: "Payee has no TIN. Mandatory 30% withholding penalty enforced pursuant to Income Tax Proclamation No. 979/2016 Art. 92(3).",
      withholdingReceipt: {
        create: {
          receiptNo: "WHT-2024-0003",
          receiptDate: new Date("2024-09-14T09:15:00Z"),
          receiptDateEth: "04/01/2017 ዓ.ም",
          withholdingAgentName: "TNT Construction & Trading",
          withholdingAgentTin: "0004589211",
          payeeName: "Mulugeta Worku (Site Hydraulic Specialist)",
          payeeNameAmharic: "ሙሉጌታ ወርቁ",
          payeeTin: null,
          taxReason: "NON_TIN_PENALTY",
          statutoryArticle: "Proclamation No. 979/2016 Art. 92(3)",
          grossBase: calc3.grossAmount,
          taxRate: calc3.whtRate,
          taxWithheld: calc3.whtAmount,
          remittedToMoREV: false,
          certifiedBy: "Ato Michael Tadesse",
        },
      },
    },
  });

  // Case 4: Bulk Fuel & Lubricants Supply Voucher (Draft Stage)
  const calc4 = calculatePaymentVoucherFinancials({
    grossAmount: 420000.0,
    category: "SITE_OPERATIONS",
    applyVat: true,
    payeeTin: "0009182736",
    retentionRate: 0,
  });

  const voucher4 = await prisma.paymentVoucher.upsert({
    where: { voucherNo: "PV-2024-0004" },
    update: {},
    create: {
      voucherNo: "PV-2024-0004",
      voucherDate: new Date("2024-09-22T16:00:00Z"),
      voucherDateEth: "12/01/2017 ዓ.ም",
      payeeType: "SUPPLIER",
      payeeName: "TotalEnergies Marketing Ethiopia S.C.",
      payeeNameAmharic: "ቶታል ኢነርጂስ ማርኬቲንግ ኢትዮጵያ አ.ማ",
      payeeTin: "0009182736",
      payeeVatNo: "VAT-001928",
      bankName: "Dashen Bank",
      bankAccountNo: "0019284019284",
      paymentMethod: "BANK_TRANSFER",
      checkOrReferenceNo: "DASHEN-FT-2024-819",
      projectId: projAwash?.id || null,
      poNumber: "PO-2024-0078",
      invoiceRef: "TE-INV-2024-8192",
      description: "Bulk supply of 5,000 Liters Low-Sulfur Diesel Fuel and hydraulic oils for site heavy plant machinery fleet",
      category: "SITE_OPERATIONS",
      grossAmount: calc4.grossAmount,
      vatRate: calc4.vatRate,
      vatAmount: calc4.vatAmount,
      totalInvoiceAmount: calc4.totalInvoiceAmount,
      whtRate: calc4.whtRate,
      whtAmount: calc4.whtAmount,
      whtReceiptNo: "WHT-2024-0004",
      retentionRate: 0,
      retentionAmount: 0,
      advanceRecovery: 0,
      otherDeductions: 0,
      netPayable: calc4.netPayable,
      currency: "ETB",
      status: "DRAFT",
      preparedBy: "Ato Michael Tadesse (Cost Accountant)",
      remarks: "Draft payment voucher. Store Issue Voucher (SIV) and pump meter calibration certificates verified.",
      withholdingReceipt: {
        create: {
          receiptNo: "WHT-2024-0004",
          receiptDate: new Date("2024-09-22T16:00:00Z"),
          receiptDateEth: "12/01/2017 ዓ.ም",
          withholdingAgentName: "TNT Construction & Trading",
          withholdingAgentTin: "0004589211",
          payeeName: "TotalEnergies Marketing Ethiopia S.C.",
          payeeNameAmharic: "ቶታል ኢነርጂስ ማርኬቲንግ ኢትዮጵያ አ.ማ",
          payeeTin: "0009182736",
          taxReason: "SUPPLY_OF_GOODS",
          statutoryArticle: "Proclamation No. 979/2016 Art. 92(1)",
          grossBase: calc4.grossAmount,
          taxRate: calc4.whtRate,
          taxWithheld: calc4.whtAmount,
          remittedToMoREV: false,
          certifiedBy: "Ato Michael Tadesse",
        },
      },
    },
  });

  console.log("Successfully seeded 4 canonical Payment Vouchers with linked Withholding Tax Receipts:");
  console.log(`- ${voucher1.voucherNo} (${voucher1.payeeName}) -> ${calc1.netPayable.toLocaleString()} ETB [DISBURSED]`);
  console.log(`- ${voucher2.voucherNo} (${voucher2.payeeName}) -> ${calc2.netPayable.toLocaleString()} ETB [APPROVED]`);
  console.log(`- ${voucher3.voucherNo} (${voucher3.payeeName}) -> ${calc3.netPayable.toLocaleString()} ETB [30% WHT PENALTY]`);
  console.log(`- ${voucher4.voucherNo} (${voucher4.payeeName}) -> ${calc4.netPayable.toLocaleString()} ETB [DRAFT]`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

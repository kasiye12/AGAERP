import { prisma } from "../src/lib/prisma";
import { formatEthiopianDate } from "../src/lib/ethiopianCalendar";

async function main() {
  console.log("Seeding Subcontractor agreements, advance payment pools & IPCs...");

  const project = await prisma.project.findFirst({
    where: { code: "PRJ-AWASH-01" },
  });

  if (!project) {
    console.error("Project PRJ-AWASH-01 not found.");
    return;
  }

  // 1. Subcontractor 1: Sur Construction Bridge Specialist PLC
  const sub1 = await prisma.subContractor.upsert({
    where: { id: "sub-awash-sur-001" },
    update: {
      name: "Sur Construction Bridge Specialist PLC",
      trade: "Concrete Pouring & Precast",
      agreementNo: "SCA-2026-0001",
      agreementDate: new Date("2026-01-15"),
      contractSum: 24000000.0,
      advancePayment: 4800000.0, // 20% mobilization advance
      advanceRecoveryRate: 20.0, // 20% amortization per IPC
      recoveredAdvance: 1600000.0, // Recovered in IPC-001
      retentionRate: 5.0, // 5% FIDIC retention
      cumulativeRetention: 400000.0,
      tinNumber: "0048192841",
      vatNumber: "9812749102",
      contactPerson: "Eng. Daniel Wolde",
      contactPhone: "+251 911 234567",
      status: "ACTIVE",
      performanceRating: 5,
      adequateManpower: true,
      qualityOfWork: "EXCELLENT",
      evaluationNotes: "Bridge pier casing and precast girders compliant with ERA and EBCS standard specifications.",
      projectId: project.id,
    },
    create: {
      id: "sub-awash-sur-001",
      name: "Sur Construction Bridge Specialist PLC",
      trade: "Concrete Pouring & Precast",
      agreementNo: "SCA-2026-0001",
      agreementDate: new Date("2026-01-15"),
      contractSum: 24000000.0,
      advancePayment: 4800000.0,
      advanceRecoveryRate: 20.0,
      recoveredAdvance: 1600000.0,
      retentionRate: 5.0,
      cumulativeRetention: 400000.0,
      tinNumber: "0048192841",
      vatNumber: "9812749102",
      contactPerson: "Eng. Daniel Wolde",
      contactPhone: "+251 911 234567",
      status: "ACTIVE",
      performanceRating: 5,
      adequateManpower: true,
      qualityOfWork: "EXCELLENT",
      evaluationNotes: "Bridge pier casing and precast girders compliant with ERA and EBCS standard specifications.",
      projectId: project.id,
    },
  });

  // 2. Subcontractor 2: Alsam Earthworks & Paving PLC
  const sub2 = await prisma.subContractor.upsert({
    where: { id: "sub-awash-alsam-002" },
    update: {
      name: "Alsam Earthworks & Paving PLC",
      trade: "Earthworks & Grading",
      agreementNo: "SCA-2026-0002",
      agreementDate: new Date("2026-02-01"),
      contractSum: 12500000.0,
      advancePayment: 2500000.0,
      advanceRecoveryRate: 20.0,
      recoveredAdvance: 800000.0,
      retentionRate: 5.0,
      cumulativeRetention: 200000.0,
      tinNumber: "0019283746",
      vatNumber: "8827364101",
      contactPerson: "Ato Girma Tadesse",
      contactPhone: "+251 922 456789",
      status: "ACTIVE",
      performanceRating: 4,
      adequateManpower: true,
      qualityOfWork: "GOOD",
      evaluationNotes: "Approach road sub-grade excavation and compaction completed per section 3.4.",
      projectId: project.id,
    },
    create: {
      id: "sub-awash-alsam-002",
      name: "Alsam Earthworks & Paving PLC",
      trade: "Earthworks & Grading",
      agreementNo: "SCA-2026-0002",
      agreementDate: new Date("2026-02-01"),
      contractSum: 12500000.0,
      advancePayment: 2500000.0,
      advanceRecoveryRate: 20.0,
      recoveredAdvance: 800000.0,
      retentionRate: 5.0,
      cumulativeRetention: 200000.0,
      tinNumber: "0019283746",
      vatNumber: "8827364101",
      contactPerson: "Ato Girma Tadesse",
      contactPhone: "+251 922 456789",
      status: "ACTIVE",
      performanceRating: 4,
      adequateManpower: true,
      qualityOfWork: "GOOD",
      evaluationNotes: "Approach road sub-grade excavation and compaction completed per section 3.4.",
      projectId: project.id,
    },
  });

  // 3. Linked Payment Voucher in AP (PV-2026-0003)
  const voucher = await prisma.paymentVoucher.upsert({
    where: { voucherNo: "PV-2026-0003" },
    update: {
      voucherDate: new Date("2026-03-15"),
      voucherDateEth: `${formatEthiopianDate(new Date("2026-03-15"), "short")} ዓ.ም`,
      payeeType: "SUBCONTRACTOR",
      payeeName: sub1.name,
      payeeTin: sub1.tinNumber,
      payeeVatNo: sub1.vatNumber,
      category: "SUBCONTRACT_WORK",
      projectId: project.id,
      subContractorId: sub1.id,
      ipcNumber: "IPC-AWASH-001",
      description: "Subcontractor IPC-AWASH-001 - C-35 Pier & Girder Precast Works",
      grossAmount: 8000000.0,
      vatRate: 15.0,
      vatAmount: 1200000.0,
      totalInvoiceAmount: 9200000.0,
      whtRate: 2.0,
      whtAmount: 160000.0,
      retentionRate: 5.0,
      retentionAmount: 400000.0,
      advanceRecovery: 1600000.0,
      otherDeductions: 0.0,
      netPayable: 7040000.0,
      status: "APPROVED",
      preparedBy: "Senior Site Quantity Surveyor",
      auditedBy: "Project Resident Engineer",
      approvedBy: "General Manager",
    },
    create: {
      voucherNo: "PV-2026-0003",
      voucherDate: new Date("2026-03-15"),
      voucherDateEth: `${formatEthiopianDate(new Date("2026-03-15"), "short")} ዓ.ም`,
      payeeType: "SUBCONTRACTOR",
      payeeName: sub1.name,
      payeeTin: sub1.tinNumber,
      payeeVatNo: sub1.vatNumber,
      category: "SUBCONTRACT_WORK",
      projectId: project.id,
      subContractorId: sub1.id,
      ipcNumber: "IPC-AWASH-001",
      description: "Subcontractor IPC-AWASH-001 - C-35 Pier & Girder Precast Works",
      grossAmount: 8000000.0,
      vatRate: 15.0,
      vatAmount: 1200000.0,
      totalInvoiceAmount: 9200000.0,
      whtRate: 2.0,
      whtAmount: 160000.0,
      retentionRate: 5.0,
      retentionAmount: 400000.0,
      advanceRecovery: 1600000.0,
      otherDeductions: 0.0,
      netPayable: 7040000.0,
      status: "APPROVED",
      preparedBy: "Senior Site Quantity Surveyor",
      auditedBy: "Project Resident Engineer",
      approvedBy: "General Manager",
    },
  });

  // 4. Create PaymentCertificate linked to sub1 and voucher
  const cert = await prisma.paymentCertificate.upsert({
    where: { id: "cert-awash-ipc-001" },
    update: {
      certificateNo: "IPC-AWASH-001",
      description: "C-35 Reinforced Concrete casting for Abutment A & Pier 1-4 including rebar fixation",
      unit: "M3",
      rate: 3200.0,
      previousQty: 0.0,
      currentQty: 2500.0,
      amount: 8000000.0,
      grossAmount: 8000000.0,
      advanceDeduction: 1600000.0, // 20% amortization
      retentionDeduction: 400000.0, // 5% FIDIC retention
      materialFuelDeduction: 0.0,
      otherDeductions: 0.0,
      vatRate: 15.0,
      vatAmount: 1200000.0,
      whtRate: 2.0,
      whtAmount: 160000.0,
      netPayable: 7040000.0,
      status: "APPROVED",
      subContractorId: sub1.id,
      paymentVoucherId: voucher.id,
    },
    create: {
      id: "cert-awash-ipc-001",
      certificateNo: "IPC-AWASH-001",
      description: "C-35 Reinforced Concrete casting for Abutment A & Pier 1-4 including rebar fixation",
      unit: "M3",
      rate: 3200.0,
      previousQty: 0.0,
      currentQty: 2500.0,
      amount: 8000000.0,
      grossAmount: 8000000.0,
      advanceDeduction: 1600000.0,
      retentionDeduction: 400000.0,
      materialFuelDeduction: 0.0,
      otherDeductions: 0.0,
      vatRate: 15.0,
      vatAmount: 1200000.0,
      whtRate: 2.0,
      whtAmount: 160000.0,
      netPayable: 7040000.0,
      status: "APPROVED",
      subContractorId: sub1.id,
      paymentVoucherId: voucher.id,
    },
  });

  console.log(`Seeded Subcontractor 1: ${sub1.name} (${sub1.agreementNo})`);
  console.log(`Seeded Subcontractor 2: ${sub2.name} (${sub2.agreementNo})`);
  console.log(`Seeded Certificate: ${cert.certificateNo} with linked PV: ${voucher.voucherNo}`);
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });

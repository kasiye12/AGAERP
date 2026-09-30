import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding commercial bank guarantees and CPOs for TNT Construction & Trading...");

  // 1. Fetch or create project references
  const awashProject = await prisma.project.findFirst({
    where: { code: "PRJ-AWASH-01" },
  });

  const addisProject = await prisma.project.findFirst({
    where: { code: "PRJ-ADDIS-15" },
  });

  // 2. Ensure Contracts
  const contract1 = await prisma.contract.upsert({
    where: { contractNo: "CON-2023-001" },
    update: {
      advancePayment: 30000000.00,
      advancePaymentCpo: "CBE-CPO-9812401",
      performanceBondNo: "BG-AWASH-PB-2023-04",
      retentionPercent: 5.0,
      clientTin: "0001827419",
      consultantName: "Transport Construction Design Share Company (TCDSCO)",
      scopeDescription: "Construction of 120m Prestressed Concrete Bridge across the Awash River including 2.4km approach road and river training works.",
    },
    create: {
      contractNo: "CON-2023-001",
      title: "Awash Bridge Construction Main Contract",
      clientName: "Ethiopian Roads Administration (ERA)",
      contractType: "PRIME_CONTRACT",
      contractValue: 150000000.00,
      signingDate: new Date("2023-01-15"),
      startDate: new Date("2023-02-01"),
      completionDate: new Date("2025-06-30"),
      advancePayment: 30000000.00,
      advancePaymentCpo: "CBE-CPO-9812401",
      performanceBondNo: "BG-AWASH-PB-2023-04",
      retentionPercent: 5.0,
      clientTin: "0001827419",
      consultantName: "Transport Construction Design Share Company (TCDSCO)",
      scopeDescription: "Construction of 120m Prestressed Concrete Bridge across the Awash River including 2.4km approach road and river training works.",
      projectId: awashProject?.id,
    },
  });

  const contract2 = await prisma.contract.upsert({
    where: { contractNo: "CON-2024-002" },
    update: {
      advancePayment: 50000000.00,
      advancePaymentCpo: "CBE-CPO-1049281",
      performanceBondNo: "BG-ABYSSINIA-PB-2024-11",
      retentionPercent: 5.0,
      clientTin: "0002948190",
      consultantName: "Associated Engineering Consultants (AEC)",
      scopeDescription: "Six-lane asphalt concrete corridor widening, BRT median transit lanes, pedestrian plazas, and integrated storm drainage.",
    },
    create: {
      contractNo: "CON-2024-002",
      title: "Bole Road Corridor Widening & Bus Rapid Transit Project",
      clientName: "Addis Ababa City Roads Authority (AACRA)",
      contractType: "PRIME_CONTRACT",
      contractValue: 250000000.00,
      signingDate: new Date("2024-01-10"),
      startDate: new Date("2024-02-01"),
      completionDate: new Date("2026-03-31"),
      advancePayment: 50000000.00,
      advancePaymentCpo: "CBE-CPO-1049281",
      performanceBondNo: "BG-ABYSSINIA-PB-2024-11",
      retentionPercent: 5.0,
      clientTin: "0002948190",
      consultantName: "Associated Engineering Consultants (AEC)",
      scopeDescription: "Six-lane asphalt concrete corridor widening, BRT median transit lanes, pedestrian plazas, and integrated storm drainage.",
      projectId: addisProject?.id,
    },
  });

  const contract3 = await prisma.contract.upsert({
    where: { contractNo: "CON-2024-003" },
    update: {
      advancePayment: 17000000.00,
      advancePaymentCpo: "HIBRET-CPO-773910",
      performanceBondNo: "BG-ZEMEN-PB-2024-15",
      retentionPercent: 5.0,
      clientTin: "0003189201",
      consultantName: "Addis Design & Supervision Works Enterprise",
      scopeDescription: "Construction of Multi-Modal Bus and Taxi Passenger Terminal, Steel Canopy Roofing, and Pavement Works at Megenagna.",
    },
    create: {
      contractNo: "CON-2024-003",
      title: "Megenagna Multi-Modal Passenger Terminal Phase 2",
      clientName: "Addis Ababa Transport Bureau",
      contractType: "PRIME_CONTRACT",
      contractValue: 85000000.00,
      signingDate: new Date("2024-02-20"),
      startDate: new Date("2024-03-01"),
      completionDate: new Date("2025-10-31"),
      advancePayment: 17000000.00,
      advancePaymentCpo: "HIBRET-CPO-773910",
      performanceBondNo: "BG-ZEMEN-PB-2024-15",
      retentionPercent: 5.0,
      clientTin: "0003189201",
      consultantName: "Addis Design & Supervision Works Enterprise",
      scopeDescription: "Construction of Multi-Modal Bus and Taxi Passenger Terminal, Steel Canopy Roofing, and Pavement Works at Megenagna.",
      projectId: addisProject?.id,
    },
  });

  // 3. Bank Guarantees for Contract 1 (Awash Bridge)
  await prisma.bankGuarantee.upsert({
    where: { guaranteeNo: "BG-CBE-APG-2023-01" },
    update: {
      amount: 30000000.00,
      amortizedAmount: 21000000.00, // 70% recovered through IPC-01 to IPC-08
      status: "ACTIVE",
    },
    create: {
      guaranteeNo: "BG-CBE-APG-2023-01",
      guaranteeType: "ADVANCE_PAYMENT",
      issuingBank: "Commercial Bank of Ethiopia (CBE)",
      bankBranch: "Addis Ababa Main Branch",
      beneficiary: "Ethiopian Roads Administration (ERA)",
      amount: 30000000.00,
      amortizedAmount: 21000000.00, // 9,000,000 ETB outstanding
      issueDate: new Date("2023-01-20"),
      effectiveDate: new Date("2023-02-01"),
      expiryDate: new Date("2025-07-31"),
      claimPeriodDays: 28,
      status: "ACTIVE",
      cpoNumber: "CBE-CPO-9812401",
      collateralRef: "CBE-FD-2023-8812 (10% Cash Margin)",
      remarks: "Advance payment guarantee for 20% mobilization under FIDIC Clause 14.2. Progressively recovered at 25% of IPC gross certifications starting from IPC #3.",
      contractId: contract1.id,
    },
  });

  await prisma.bankGuarantee.upsert({
    where: { guaranteeNo: "BG-AWASH-PB-2023-04" },
    update: {
      amount: 15000000.00,
      status: "ACTIVE",
    },
    create: {
      guaranteeNo: "BG-AWASH-PB-2023-04",
      guaranteeType: "PERFORMANCE_BOND",
      issuingBank: "Awash Bank",
      bankBranch: "Finfine Branch",
      beneficiary: "Ethiopian Roads Administration (ERA)",
      amount: 15000000.00,
      amortizedAmount: 0.00,
      issueDate: new Date("2023-01-18"),
      effectiveDate: new Date("2023-02-01"),
      expiryDate: new Date("2026-06-30"),
      claimPeriodDays: 28,
      status: "ACTIVE",
      cpoNumber: "AWASH-PB-449102",
      collateralRef: "Credit Facility Agreement #AWB-CORP-2023-019",
      remarks: "Unconditional performance security under FIDIC Clause 4.2 (10% of accepted contract sum). Valid through Taking-Over Certificate (TOC) and 365-day DLP.",
      contractId: contract1.id,
    },
  });

  await prisma.bankGuarantee.upsert({
    where: { guaranteeNo: "BG-DASHEN-RET-2023-09" },
    update: {
      amount: 7500000.00,
      status: "ACTIVE",
    },
    create: {
      guaranteeNo: "BG-DASHEN-RET-2023-09",
      guaranteeType: "RETENTION_MONEY",
      issuingBank: "Dashen Bank",
      bankBranch: "Bole Medhanealem Branch",
      beneficiary: "Ethiopian Roads Administration (ERA)",
      amount: 7500000.00,
      amortizedAmount: 0.00,
      issueDate: new Date("2023-09-15"),
      effectiveDate: new Date("2023-10-01"),
      expiryDate: new Date("2026-08-31"),
      claimPeriodDays: 28,
      status: "ACTIVE",
      cpoNumber: "DASHEN-BG-77312",
      collateralRef: "Fixed Deposit #DSH-FD-9941",
      remarks: "Bank guarantee issued in lieu of second 50% cash retention money retention deduction per FIDIC Clause 14.9.",
      contractId: contract1.id,
    },
  });

  // 4. Bank Guarantees for Contract 2 (Bole Road Corridor)
  await prisma.bankGuarantee.upsert({
    where: { guaranteeNo: "BG-CBE-APG-2024-05" },
    update: {
      amount: 50000000.00,
      amortizedAmount: 15000000.00, // 35,000,000 ETB outstanding
      status: "ACTIVE",
    },
    create: {
      guaranteeNo: "BG-CBE-APG-2024-05",
      guaranteeType: "ADVANCE_PAYMENT",
      issuingBank: "Commercial Bank of Ethiopia (CBE)",
      bankBranch: "Bole Branch",
      beneficiary: "Addis Ababa City Roads Authority (AACRA)",
      amount: 50000000.00,
      amortizedAmount: 15000000.00,
      issueDate: new Date("2024-01-25"),
      effectiveDate: new Date("2024-02-01"),
      expiryDate: new Date("2026-11-30"),
      claimPeriodDays: 28,
      status: "ACTIVE",
      cpoNumber: "CBE-CPO-1049281",
      collateralRef: "Corporate Lien #CBE-CR-2024-5510",
      remarks: "Advance Payment mobilization bond under PPPA Directive Article 160. Subject to quarterly amortized reduction upon engineer's payment certificates.",
      contractId: contract2.id,
    },
  });

  await prisma.bankGuarantee.upsert({
    where: { guaranteeNo: "BG-ABYSSINIA-PB-2024-11" },
    update: {
      amount: 25000000.00,
      status: "ACTIVE",
    },
    create: {
      guaranteeNo: "BG-ABYSSINIA-PB-2024-11",
      guaranteeType: "PERFORMANCE_BOND",
      issuingBank: "Bank of Abyssinia",
      bankBranch: "Legehar Branch",
      beneficiary: "Addis Ababa City Roads Authority (AACRA)",
      amount: 25000000.00,
      amortizedAmount: 0.00,
      issueDate: new Date("2024-01-15"),
      effectiveDate: new Date("2024-02-01"),
      expiryDate: new Date("2026-09-30"),
      claimPeriodDays: 28,
      status: "ACTIVE",
      cpoNumber: "BOA-PB-2024-8192",
      collateralRef: "Machinery Hypothecation #BOA-M-9912",
      remarks: "Unconditional performance guarantee under AACRA standard conditions of contract. 10% of revised contract sum.",
      contractId: contract2.id,
    },
  });

  await prisma.bankGuarantee.upsert({
    where: { guaranteeNo: "BG-NIB-BID-2024-02" },
    update: {
      amount: 2500000.00,
      status: "RELEASED",
    },
    create: {
      guaranteeNo: "BG-NIB-BID-2024-02",
      guaranteeType: "BID_BOND",
      issuingBank: "Nib International Bank",
      bankBranch: "Central Branch",
      beneficiary: "Addis Ababa City Roads Authority (AACRA)",
      amount: 2500000.00,
      amortizedAmount: 2500000.00,
      issueDate: new Date("2023-11-01"),
      effectiveDate: new Date("2023-11-01"),
      expiryDate: new Date("2024-03-31"),
      claimPeriodDays: 28,
      status: "RELEASED",
      cpoNumber: "NIB-CPO-881726",
      collateralRef: "100% Cash Covered CPO",
      remarks: "Tender bond / Bid security CPO for Bole Corridor competitive bidding. Returned and fully discharged following award and PB submission.",
      contractId: contract2.id,
    },
  });

  // 5. Bank Guarantees for Contract 3 (Megenagna Terminal)
  await prisma.bankGuarantee.upsert({
    where: { guaranteeNo: "BG-HIBRET-APG-2024-08" },
    update: {
      amount: 17000000.00,
      amortizedAmount: 17000000.00, // 100% amortized
      status: "AMORTIZED",
    },
    create: {
      guaranteeNo: "BG-HIBRET-APG-2024-08",
      guaranteeType: "ADVANCE_PAYMENT",
      issuingBank: "Hibret Bank",
      bankBranch: "Hidasse Branch",
      beneficiary: "Addis Ababa Transport Bureau",
      amount: 17000000.00,
      amortizedAmount: 17000000.00,
      issueDate: new Date("2024-02-25"),
      effectiveDate: new Date("2024-03-01"),
      expiryDate: new Date("2025-12-31"),
      claimPeriodDays: 28,
      status: "AMORTIZED",
      cpoNumber: "HIBRET-CPO-773910",
      collateralRef: "Cash Margin Certificate #HBT-FD-1182",
      remarks: "Advance Payment mobilization guarantee 100% fully amortized and recovered across Interim Payment Certificates IPC-01 through IPC-06.",
      contractId: contract3.id,
    },
  });

  // Expedited expiry for demonstration of early warning alerts (expiring in 28 days)
  const expiringDate = new Date();
  expiringDate.setDate(expiringDate.getDate() + 28);

  await prisma.bankGuarantee.upsert({
    where: { guaranteeNo: "BG-ZEMEN-PB-2024-15" },
    update: {
      amount: 8500000.00,
      expiryDate: expiringDate,
      status: "ACTIVE",
    },
    create: {
      guaranteeNo: "BG-ZEMEN-PB-2024-15",
      guaranteeType: "PERFORMANCE_BOND",
      issuingBank: "Zemen Bank",
      bankBranch: "Main Branch",
      beneficiary: "Addis Ababa Transport Bureau",
      amount: 8500000.00,
      amortizedAmount: 0.00,
      issueDate: new Date("2024-02-22"),
      effectiveDate: new Date("2024-03-01"),
      expiryDate: expiringDate,
      claimPeriodDays: 28,
      status: "ACTIVE",
      cpoNumber: "ZMN-BG-2024-9910",
      collateralRef: "Asset Debenture #ZMN-DB-0012",
      remarks: "URGENT EXPIRY RADAR: Performance bond expiring within 30 days. Formal rider letter submitted to Zemen Bank for 6-month validity extension.",
      contractId: contract3.id,
    },
  });

  console.log("Successfully seeded commercial bank guarantees and CPOs!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

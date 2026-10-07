import { PrismaClient } from "@prisma/client";
import { generateDocumentSecurityHash } from "../src/lib/documentSecurity";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Price Index Bulletins (ESS / CSA)...");

  // 1. Seed Monthly Cost Index Bulletins
  const bulletins = [
    {
      bulletinCode: "CSA-2026-06",
      periodMonth: "Jun 2026",
      periodYear: 2026,
      sourceAgency: "Ethiopian Statistics Service (ESS / CSA)",
      publishedDate: new Date("2026-06-30"),
      indexLabor: 128.40,
      indexFuel: 142.10,
      indexCement: 135.50,
      indexBitumen: 148.20,
      indexSteel: 156.80,
      indexEquipment: 131.60,
      consumerPriceIndex: 145.20,
      remarks: "National Average Construction Price Indices - Sene 2016",
    },
    {
      bulletinCode: "CSA-2026-07",
      periodMonth: "Jul 2026",
      periodYear: 2026,
      sourceAgency: "Ethiopian Statistics Service (ESS / CSA)",
      publishedDate: new Date("2026-07-31"),
      indexLabor: 130.50,
      indexFuel: 145.80,
      indexCement: 139.20,
      indexBitumen: 152.40,
      indexSteel: 161.00,
      indexEquipment: 134.20,
      consumerPriceIndex: 148.90,
      remarks: "National Average Construction Price Indices - Hamle 2016",
    },
    {
      bulletinCode: "CSA-2026-08",
      periodMonth: "Aug 2026",
      periodYear: 2026,
      sourceAgency: "Ethiopian Statistics Service (ESS / CSA)",
      publishedDate: new Date("2026-08-31"),
      indexLabor: 133.20,
      indexFuel: 151.40,
      indexCement: 144.60,
      indexBitumen: 158.90,
      indexSteel: 166.50,
      indexEquipment: 138.10,
      consumerPriceIndex: 153.40,
      remarks: "National Average Construction Price Indices - Nehase 2016",
    },
    {
      bulletinCode: "CSA-2026-09",
      periodMonth: "Sep 2026",
      periodYear: 2026,
      sourceAgency: "Ethiopian Statistics Service (ESS / CSA)",
      publishedDate: new Date("2026-09-30"),
      indexLabor: 136.80,
      indexFuel: 159.20,
      indexCement: 152.00,
      indexBitumen: 165.70,
      indexSteel: 174.30,
      indexEquipment: 142.50,
      consumerPriceIndex: 158.70,
      remarks: "National Average Construction Price Indices - Meskerem 2017",
    },
  ];

  for (const b of bulletins) {
    await prisma.priceIndexBulletin.upsert({
      where: { bulletinCode: b.bulletinCode },
      update: b,
      create: b,
    });
  }

  // 2. Fetch target contracts and projects
  const awashContract = await prisma.contract.findFirst({
    where: { contractNo: "CON-2023-001" },
  });
  const boleContract = await prisma.contract.findFirst({
    where: { contractNo: "CON-2024-002" },
  });
  const megenagnaContract = await prisma.contract.findFirst({
    where: { contractNo: "CON-2024-003" },
  });

  if (!awashContract || !boleContract || !megenagnaContract) {
    console.error("Missing required contracts. Please run database setup.");
    return;
  }

  console.log("Seeding FIDIC Cl. 13.8 Price Adjustment Certificates...");

  const certificatesData = [
    {
      certificateNo: "PA-2026-0001",
      formCode: "MODEL PA-01",
      docRef: "OF/TNT/CON/068",
      ipcRef: "IPC-008",
      billingMonth: "Meskerem 2017 / Sep 2026",
      billingMonthEth: "መስከረም 2017 ዓ.ም",
      issueDate: new Date("2026-09-30"),
      contractId: awashContract.id,
      projectId: awashContract.projectId,
      executedWorkValuation: 14850000.0,
      weightFixed: 0.15,
      weightLabor: 0.20,
      weightFuel: 0.25,
      weightCement: 0.15,
      weightBitumen: 0.10,
      weightSteel: 0.10,
      weightEquipment: 0.05,
      baseIndexLabor: 110.0,
      baseIndexFuel: 118.0,
      baseIndexCement: 115.0,
      baseIndexBitumen: 120.0,
      baseIndexSteel: 125.0,
      baseIndexEquipment: 112.0,
      currentIndexLabor: 136.8,
      currentIndexFuel: 159.2,
      currentIndexCement: 152.0,
      currentIndexBitumen: 165.7,
      currentIndexSteel: 174.3,
      currentIndexEquipment: 142.5,
      adjustmentFactorPn: 1.34148,
      escalationRatePercent: 34.148,
      netEscalationAmount: 5070978.0,
      cumulativePrevious: 8420000.0,
      cumulativeToDate: 13490978.0,
      status: "EMPLOYER_APPROVED",
      engineerRemarks: "Verified in accordance with FIDIC 1999 Red Book Clause 13.8 using CSA September 2026 bulletin indices.",
      contractorQS: "Eng. Dawit Tadesse (Senior Commercial QS)",
      residentEngineer: "Eng. Fikru Haile (Resident Engineer)",
      employerRep: "Ato Getachew Molla (ERA Project Coordinator)",
    },
    {
      certificateNo: "PA-2026-0002",
      formCode: "MODEL PA-01",
      docRef: "OF/TNT/CON/068",
      ipcRef: "IPC-007",
      billingMonth: "Nehase 2016 / Aug 2026",
      billingMonthEth: "ነሐሴ 2016 ዓ.ም",
      issueDate: new Date("2026-08-31"),
      contractId: boleContract.id,
      projectId: boleContract.projectId,
      executedWorkValuation: 22400000.0,
      weightFixed: 0.15,
      weightLabor: 0.22,
      weightFuel: 0.23,
      weightCement: 0.12,
      weightBitumen: 0.14,
      weightSteel: 0.09,
      weightEquipment: 0.05,
      baseIndexLabor: 112.0,
      baseIndexFuel: 120.0,
      baseIndexCement: 118.0,
      baseIndexBitumen: 124.0,
      baseIndexSteel: 128.0,
      baseIndexEquipment: 115.0,
      currentIndexLabor: 133.2,
      currentIndexFuel: 151.4,
      currentIndexCement: 144.6,
      currentIndexBitumen: 158.9,
      currentIndexSteel: 166.5,
      currentIndexEquipment: 138.1,
      adjustmentFactorPn: 1.25824,
      escalationRatePercent: 25.824,
      netEscalationAmount: 5784576.0,
      cumulativePrevious: 11250000.0,
      cumulativeToDate: 17034576.0,
      status: "ENGINEER_CERTIFIED",
      engineerRemarks: "Computed strictly per contract special conditions schedule of cost indices.",
      contractorQS: "Eng. Dawit Tadesse (Senior Commercial QS)",
      residentEngineer: "Eng. Solomon Zewdu (Supervising Engineer)",
      employerRep: "Eng. Birhanu Kebede (AACRA Commercial Head)",
    },
    {
      certificateNo: "PA-2026-0003",
      formCode: "MODEL PA-01",
      docRef: "OF/TNT/CON/068",
      ipcRef: "IPC-009",
      billingMonth: "Meskerem 2017 / Sep 2026",
      billingMonthEth: "መስከረም 2017 ዓ.ም",
      issueDate: new Date("2026-09-25"),
      contractId: megenagnaContract.id,
      projectId: megenagnaContract.projectId,
      executedWorkValuation: 18920000.0,
      weightFixed: 0.15,
      weightLabor: 0.20,
      weightFuel: 0.20,
      weightCement: 0.18,
      weightBitumen: 0.05,
      weightSteel: 0.17,
      weightEquipment: 0.05,
      baseIndexLabor: 115.0,
      baseIndexFuel: 122.0,
      baseIndexCement: 120.0,
      baseIndexBitumen: 125.0,
      baseIndexSteel: 130.0,
      baseIndexEquipment: 118.0,
      currentIndexLabor: 136.8,
      currentIndexFuel: 159.2,
      currentIndexCement: 152.0,
      currentIndexBitumen: 165.7,
      currentIndexSteel: 174.3,
      currentIndexEquipment: 142.5,
      adjustmentFactorPn: 1.28915,
      escalationRatePercent: 28.915,
      netEscalationAmount: 5470718.0,
      cumulativePrevious: 9840000.0,
      cumulativeToDate: 15310718.0,
      status: "SUBMITTED",
      engineerRemarks: "Awaiting final endorsement by Employer Project Committee.",
      contractorQS: "Eng. Dawit Tadesse (Senior Commercial QS)",
      residentEngineer: "Eng. Petros Hailu (Resident Engineer)",
      employerRep: "Ato Tsegaye Alemayehu (Client Representative)",
    },
    {
      certificateNo: "PA-2026-0004",
      formCode: "MODEL PA-01",
      docRef: "OF/TNT/CON/068",
      ipcRef: "IPC-006",
      billingMonth: "Hamle 2016 / Jul 2026",
      billingMonthEth: "ሐምሌ 2016 ዓ.ም",
      issueDate: new Date("2026-07-28"),
      contractId: awashContract.id,
      projectId: awashContract.projectId,
      executedWorkValuation: 9600000.0,
      weightFixed: 0.15,
      weightLabor: 0.20,
      weightFuel: 0.25,
      weightCement: 0.15,
      weightBitumen: 0.10,
      weightSteel: 0.10,
      weightEquipment: 0.05,
      baseIndexLabor: 110.0,
      baseIndexFuel: 118.0,
      baseIndexCement: 115.0,
      baseIndexBitumen: 120.0,
      baseIndexSteel: 125.0,
      baseIndexEquipment: 112.0,
      currentIndexLabor: 130.5,
      currentIndexFuel: 145.8,
      currentIndexCement: 139.2,
      currentIndexBitumen: 152.4,
      currentIndexSteel: 161.0,
      currentIndexEquipment: 134.2,
      adjustmentFactorPn: 1.22890,
      escalationRatePercent: 22.890,
      netEscalationAmount: 2197440.0,
      cumulativePrevious: 6222560.0,
      cumulativeToDate: 8420000.0,
      status: "PAID",
      engineerRemarks: "Fully disbursed and cleared through Commercial Bank of Ethiopia treasury transfer.",
      contractorQS: "Eng. Dawit Tadesse (Senior Commercial QS)",
      residentEngineer: "Eng. Fikru Haile (Resident Engineer)",
      employerRep: "Ato Getachew Molla (ERA Project Coordinator)",
    },
  ];

  for (const cert of certificatesData) {
    const sec = generateDocumentSecurityHash({
      referenceNumber: cert.certificateNo,
      documentType: "MODEL_PA_01",
      title: `Price Adjustment (${cert.billingMonth}) • ${cert.ipcRef}`,
      department: "COMMERCIAL_CONTRACTS",
      issueDate: cert.issueDate,
      projectId: cert.projectId || undefined,
      totalValuation: cert.netEscalationAmount,
    });

    await prisma.priceAdjustmentCertificate.upsert({
      where: { certificateNo: cert.certificateNo },
      update: {
        ...cert,
        securityHash: sec.sha256Hash,
      },
      create: {
        ...cert,
        securityHash: sec.sha256Hash,
      },
    });
  }

  console.log("Seeded Price Adjustment Certificates and Bulletins successfully.");
}

main()
  .catch((e) => {
    console.error("Seeding error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

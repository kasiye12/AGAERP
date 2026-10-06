import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Phase 168: Subcontractor Contra-Charges, Material Debits & Plant Hire Offsets...");

  const projects = await prisma.project.findMany();
  const awash = projects.find((p) => p.code === "PRJ-AWASH-01") || projects[0];
  const bole = projects.find((p) => p.code === "PRJ-ADDIS-15") || projects[1] || projects[0];

  const surSub = await prisma.subContractor.findFirst({
    where: { name: { contains: "Sur Construction" } },
  });
  const alsamSub = await prisma.subContractor.findFirst({
    where: { name: { contains: "Alsam Earthworks" } },
  });
  const tekSub = await prisma.subContractor.findFirst({
    where: { name: { contains: "Tekleberhan" } },
  });

  if (!surSub || !alsamSub || !tekSub) {
    console.error("Subcontractors not found for seeding contra-charges.");
    return;
  }

  // Clean existing contra-charge records
  await prisma.subcontractorContraCharge.deleteMany({});

  // 1. Sur Construction: Material Supply (Cement) - Deducted from IPC-002
  await prisma.subcontractorContraCharge.create({
    data: {
      chargeRef: "CC/2026/0001",
      docRef: "OF/TNT/CON/056",
      subContractorId: surSub.id,
      projectId: awash.id,
      chargeCategory: "MATERIAL_SUPPLY",
      chargeDate: new Date("2025-11-20"),
      description:
        "500 bags of Dangote Ordinary Portland Cement (OPC 42.5N) supplied from TNT Central Store for Pier 3 footing casting.",
      supportingDocRef: "SIV-2025-0812",
      quantity: 500.0,
      unitOfMeasure: "BAGS",
      unitRate: 1650.0,
      grossAmount: 825000.0,
      administrativeMarkup: 10.0,
      markupAmount: 82500.0,
      totalChargeAmount: 907500.0,
      deductedFromIpcRef: "IPC-002",
      status: "DEDUCTED_FROM_IPC",
      issuedBy: "Eng. Tariku Moges (Lead QS & RE)",
      subcontractorRepresentative: "Ato Yohannes Haile (Sur Site Agent)",
      pmApprovedBy: "Eng. Abebe Kebede (PM)",
      agreedDate: new Date("2025-11-25"),
      remarks:
        "Material backcharge authorized under Subcontract Clause 13. Deducted on IPC-002 payment certificate.",
    },
  });

  // 2. Sur Construction: Heavy Plant Hire (CAT 336D) - Agreed, pending IPC-004
  await prisma.subcontractorContraCharge.create({
    data: {
      chargeRef: "CC/2026/0002",
      docRef: "OF/TNT/CON/056",
      subContractorId: surSub.id,
      projectId: awash.id,
      chargeCategory: "EQUIPMENT_HIRE",
      chargeDate: new Date("2026-03-10"),
      description:
        "Caterpillar 336D Hydraulic Excavator with operator deployed for deep riverbed cofferdam excavation (Ch. 12+400).",
      supportingDocRef: "SMU-CAT-336D-LOG-44",
      quantity: 80.0,
      unitOfMeasure: "HOURS",
      unitRate: 3800.0,
      grossAmount: 304000.0,
      administrativeMarkup: 10.0,
      markupAmount: 30400.0,
      totalChargeAmount: 334400.0,
      deductedFromIpcRef: "IPC-004 (Pending)",
      status: "AGREED",
      issuedBy: "Eng. Tariku Moges (Lead QS & RE)",
      subcontractorRepresentative: "Ato Yohannes Haile (Sur Site Agent)",
      pmApprovedBy: "Eng. Abebe Kebede (PM)",
      agreedDate: new Date("2026-03-15"),
      remarks:
        "Hour meter sheets verified by plant timekeeper. Offset agreed for deduction on upcoming IPC-004.",
    },
  });

  // 3. Alsam Earthworks: Fuel Dispense - Deducted from IPC-001
  await prisma.subcontractorContraCharge.create({
    data: {
      chargeRef: "CC/2026/0003",
      docRef: "OF/TNT/CON/056",
      subContractorId: alsamSub.id,
      projectId: awash.id,
      chargeCategory: "FUEL_DISPENSE",
      chargeDate: new Date("2025-09-15"),
      description:
        "2,500 Liters of Gas Oil (Diesel) dispensed from TNT Mobile Bowser truck FB-AWASH-01 for subcontractor dump trucks.",
      supportingDocRef: "FIV/AWASH/2025/0129",
      quantity: 2500.0,
      unitOfMeasure: "LITERS",
      unitRate: 96.5,
      grossAmount: 241250.0,
      administrativeMarkup: 5.0,
      markupAmount: 12062.5,
      totalChargeAmount: 253312.5,
      deductedFromIpcRef: "IPC-001",
      status: "DEDUCTED_FROM_IPC",
      issuedBy: "Eng. Tariku Moges (Lead QS & RE)",
      subcontractorRepresentative: "Ato Bisrat Kassa (Alsam PM)",
      pmApprovedBy: "Eng. Abebe Kebede (PM)",
      agreedDate: new Date("2025-09-20"),
      remarks:
        "Form OF-033 fuel vouchers reconciled with bowser flow meter. Deducted on IPC-001.",
    },
  });

  // 4. Tekleberhan Ambaye: Defect Remediation - Notified & Under Review
  await prisma.subcontractorContraCharge.create({
    data: {
      chargeRef: "CC/2026/0004",
      docRef: "OF/TNT/CON/056",
      subContractorId: tekSub.id,
      projectId: bole.id,
      chargeCategory: "DEFECT_RECTIFICATION",
      chargeDate: new Date("2026-03-25"),
      description:
        "Third-party structural epoxy injection and honeycombing rectification on Diaphragm Wall Panel DW-04 following subcontractor quality rejection notice NCR-012.",
      supportingDocRef: "NCR-2026-BOLE-012",
      quantity: 1.0,
      unitOfMeasure: "LS",
      unitRate: 175000.0,
      grossAmount: 175000.0,
      administrativeMarkup: 15.0,
      markupAmount: 26250.0,
      totalChargeAmount: 201250.0,
      status: "NOTIFIED",
      issuedBy: "Eng. Melaku Fisseha (Lead QS - Bole)",
      subcontractorRepresentative: "Eng. Dawit Mengistu (Tekleberhan RE)",
      pmApprovedBy: "Eng. Sintayehu Zewde (PM)",
      remarks:
        "Subcontractor failed to rectify non-conformance within 7-day contractual cure notice period. TNT mobilized specialist remedial contractor pursuant to Subcontract Clause 15.",
    },
  });

  console.log("✅ Seed completed for Phase 168: Subcontractor Contra-Charges, Material Debits & Plant Hire Offsets!");
}

main()
  .catch((e) => {
    console.error("Error seeding contra charges:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

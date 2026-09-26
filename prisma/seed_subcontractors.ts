import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Subcontractors for Bole Road Expansion...");

  const boleProject = await prisma.project.findFirst({
    where: { code: "PRJ-ADDIS-15" },
  });

  if (!boleProject) {
    console.log("Bole project not found.");
    return;
  }

  const existing = await prisma.subContractor.findMany({
    where: { projectId: boleProject.id },
  });

  if (existing.length > 0) {
    console.log(`Bole project already has ${existing.length} subcontractors.`);
    return;
  }

  const subs = [
    {
      name: "Sheger Asphalt & Bitumen Works PLC",
      trade: "Asphalt Paving & Bitumen",
      agreementDate: new Date("2024-02-15"),
      status: "ACTIVE",
      tinNumber: "0048192831",
      contractSum: 28000000,
      contactPerson: "Eng. Yohannes Bekele",
      contactPhone: "+251 911 405921",
      performanceRating: 5,
      adequateManpower: true,
      qualityOfWork: "EXCELLENT",
      evaluationNotes: "Exceptional compaction densities and surface smoothness on Chainage 0+000 to 1+400. Meets ERA Specification Division 4000.",
      certs: [
        {
          certificateNo: "IPC-SC-BL-001",
          description: "Asphalt concrete binder course (AC 20) casting - 4,500 m²",
          unit: "M2",
          rate: 1800,
          previousQty: 0,
          currentQty: 4500,
          amount: 8100000,
          status: "PAID",
        },
        {
          certificateNo: "IPC-SC-BL-002",
          description: "Asphalt wearing course (AC 14) casting - 3,200 m²",
          unit: "M2",
          rate: 2100,
          previousQty: 4500,
          currentQty: 3200,
          amount: 6720000,
          status: "APPROVED",
        },
      ],
    },
    {
      name: "Abyssinia Precast & Hydraulic Culverts Corp",
      trade: "Drainage Box Culvert & Precast",
      agreementDate: new Date("2024-03-01"),
      status: "ACTIVE",
      tinNumber: "0072918472",
      contractSum: 16500000,
      contactPerson: "Ato Mulatu Assefa",
      contactPhone: "+251 922 884719",
      performanceRating: 4,
      adequateManpower: true,
      qualityOfWork: "GOOD",
      evaluationNotes: "Precast box culvert segments comply with 28-day compressive strength requirements (C-30/37).",
      certs: [
        {
          certificateNo: "IPC-SC-BL-003",
          description: "Supply and installation of 2m x 2m RC precast box culverts (65 linear meters)",
          unit: "ML",
          rate: 75000,
          previousQty: 0,
          currentQty: 65,
          amount: 4875000,
          status: "PAID",
        },
      ],
    },
    {
      name: "Addis Electromechanical & Traffic Automation PLC",
      trade: "Electrical & MEP Installation",
      agreementDate: new Date("2024-04-10"),
      status: "ACTIVE",
      tinNumber: "0039281729",
      contractSum: 11200000,
      contactPerson: "W/ro Selamawit Haile",
      contactPhone: "+251 930 192847",
      performanceRating: 4,
      adequateManpower: true,
      qualityOfWork: "GOOD",
      evaluationNotes: "Underground conduit trenching and duct installation progressing in sync with curb-stone setting.",
      certs: [
        {
          certificateNo: "IPC-SC-BL-004",
          description: "Heavy-duty HDPE underground conduit laying & pull boxes (1,200 meters)",
          unit: "M",
          rate: 2200,
          previousQty: 0,
          currentQty: 1200,
          amount: 2640000,
          status: "PENDING",
        },
      ],
    },
  ];

  for (const s of subs) {
    const createdSub = await prisma.subContractor.create({
      data: {
        projectId: boleProject.id,
        name: s.name,
        trade: s.trade,
        agreementDate: s.agreementDate,
        status: s.status,
        tinNumber: s.tinNumber,
        contractSum: s.contractSum,
        contactPerson: s.contactPerson,
        contactPhone: s.contactPhone,
        performanceRating: s.performanceRating,
        adequateManpower: s.adequateManpower,
        qualityOfWork: s.qualityOfWork,
        evaluationNotes: s.evaluationNotes,
      },
    });

    for (const c of s.certs) {
      await prisma.paymentCertificate.create({
        data: {
          subContractorId: createdSub.id,
          certificateNo: c.certificateNo,
          description: c.description,
          unit: c.unit,
          rate: c.rate,
          previousQty: c.previousQty,
          currentQty: c.currentQty,
          amount: c.amount,
          status: c.status,
        },
      });
    }
  }

  console.log("Seeded Bole Road Expansion subcontractors and IPCs!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

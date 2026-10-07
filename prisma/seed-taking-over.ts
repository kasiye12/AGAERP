import { PrismaClient } from "@prisma/client";
import { generateDocumentSecurityHash } from "../src/lib/documentSecurity";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding FIDIC Cl. 10 Taking-Over Certificates & Snagging Lists...");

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

  const certificatesData = [
    {
      certificateNo: "TOC-2026-0001",
      formCode: "MODEL TOC-01",
      docRef: "OF/TNT/CON/070",
      takingOverScope: "SECTION_A",
      scopeDescription: "Main Bridge Substructure, Superstructure Cross-Girders & Dual 1.5km Approach Roads",
      sectionChainage: "Km 13+250 - Km 14+750",
      substantialCompletionDate: new Date("2026-09-25"),
      completionDateEth: "መስከረም 15, 2017 ዓ.ም",
      dnpDays: 365,
      dnpExpiryDate: new Date("2027-09-25"),
      dnpExpiryDateEth: "መስከረም 15, 2018 ዓ.ም",
      totalCertifiedContractValue: 184500000.0,
      retentionTotalWithheld: 9225000.0,
      retention50ReleaseSum: 4612500.0,
      retentionBalanceRemaining: 4612500.0,
      status: "DNP_ACTIVE",
      handoverNotes: "Joint Handover Committee completed physical site inspection. Tests on Completion (static load test, core compressive strength, asphalt core density) all conformed to ERA Specifications. First 50% retention moiety release authorized.",
      contractorRepresentative: "Eng. Dawit Tadesse (Project Manager)",
      supervisingConsultant: "Eng. Fikru Haile (Resident Engineer)",
      employerRepresentative: "Ato Getachew Molla (ERA Project Coordinator)",
      authorityRepresentative: "Eng. Mesfin Assefa (Regional Infrastructure Bureau)",
      contractId: awashContract.id,
      projectId: awashContract.projectId,
      snags: [
        {
          itemNo: 1,
          description: "Touch up two coats of polyurethane protective paint on Pier P-02 elastomeric bearing pedestals.",
          location: "Pier P-02 / Km 14+300",
          responsibleTrade: "STRUCTURAL",
          targetRectificationDate: new Date("2026-10-15"),
          status: "VERIFIED_BY_ENGINEER",
          verifiedBy: "Eng. Fikru Haile",
          verifiedAt: new Date("2026-10-02"),
          remarks: "Verified clean and free of overspray.",
        },
        {
          itemNo: 2,
          description: "Clear debris and remove temporary falsework anchors from riverbed flood channel beneath Abutment A1.",
          location: "Abutment A1 / Km 13+250",
          responsibleTrade: "DRAINAGE",
          targetRectificationDate: new Date("2026-10-20"),
          status: "RECTIFIED",
          remarks: "Anchors cut flush with bed level and cleared.",
        },
        {
          itemNo: 3,
          description: "Final commissioning test and lux reading calibration on 12 units solar LED roadway lighting poles.",
          location: "Approach Road Km 13+500 - Km 14+200",
          responsibleTrade: "ELECTRICAL",
          targetRectificationDate: new Date("2026-10-30"),
          status: "IN_PROGRESS",
          remarks: "Battery storage levels nominal; awaiting night lux survey.",
        },
        {
          itemNo: 4,
          description: "Desilt and install galvanized wire mesh trash screens at trapezoidal side ditch outlets.",
          location: "Side Ditch Outfall Km 14+650 Right",
          responsibleTrade: "DRAINAGE",
          targetRectificationDate: new Date("2026-11-05"),
          status: "PENDING",
        },
      ],
    },
    {
      certificateNo: "TOC-2026-0002",
      formCode: "MODEL TOC-01",
      docRef: "OF/TNT/CON/070",
      takingOverScope: "SECTION_A",
      scopeDescription: "Section A: Airport Interchange to Edna Mall Junction Carriageway & BRT Median",
      sectionChainage: "Km 0+000 - Km 3+800",
      substantialCompletionDate: new Date("2026-08-10"),
      completionDateEth: "ነሐሴ 4, 2016 ዓ.ም",
      dnpDays: 365,
      dnpExpiryDate: new Date("2027-08-10"),
      dnpExpiryDateEth: "ነሐሴ 4, 2017 ዓ.ም",
      totalCertifiedContractValue: 96000000.0,
      retentionTotalWithheld: 4800000.0,
      retention50ReleaseSum: 2400000.0,
      retentionBalanceRemaining: 2400000.0,
      status: "ENGINEER_CERTIFIED",
      handoverNotes: "Substantial completion certified by Supervising Engineer. Carriageway opened to public BRT trial operations.",
      contractorRepresentative: "Eng. Dawit Tadesse (Project Manager)",
      supervisingConsultant: "Eng. Solomon Zewdu (Supervising Engineer)",
      employerRepresentative: "Eng. Birhanu Kebede (AACRA Commercial Head)",
      authorityRepresentative: "Commander Hailu Tura (Addis Ababa Traffic Management Agency)",
      contractId: boleContract.id,
      projectId: boleContract.projectId,
      snags: [
        {
          itemNo: 1,
          description: "Apply thermoplastic reflective glass-bead pedestrian crossing markings at Medhanialem roundabout.",
          location: "Km 2+450 Junction",
          responsibleTrade: "ROAD_MARKING",
          targetRectificationDate: new Date("2026-09-15"),
          status: "VERIFIED_BY_ENGINEER",
          verifiedBy: "Eng. Solomon Zewdu",
          verifiedAt: new Date("2026-09-12"),
        },
        {
          itemNo: 2,
          description: "Torque check and re-align 45 linear meters of pedestrian median barrier fence bolts.",
          location: "Km 1+200 - Km 1+245 Median",
          responsibleTrade: "STRUCTURAL",
          targetRectificationDate: new Date("2026-09-30"),
          status: "RECTIFIED",
        },
        {
          itemNo: 3,
          description: "Adjust 4 stormwater drop-inlet manhole frames to flush road level (tolerance +- 3mm).",
          location: "Km 3+100 Left Carriageway",
          responsibleTrade: "FINISHING",
          targetRectificationDate: new Date("2026-10-15"),
          status: "PENDING",
        },
      ],
    },
    {
      certificateNo: "TOC-2026-0003",
      formCode: "MODEL TOC-01",
      docRef: "OF/TNT/CON/070",
      takingOverScope: "PARTIAL_FACILITY",
      scopeDescription: "North Bus Platform Canopy, High-Capacity Ticketing Booths & Commuter Covered Walkways",
      sectionChainage: "Terminal Zone North Platform",
      substantialCompletionDate: new Date("2026-10-01"),
      completionDateEth: "መስከረም 21, 2017 ዓ.ም",
      dnpDays: 365,
      dnpExpiryDate: new Date("2027-10-01"),
      dnpExpiryDateEth: "መስከረም 21, 2018 ዓ.ም",
      totalCertifiedContractValue: 64200000.0,
      retentionTotalWithheld: 3210000.0,
      retention50ReleaseSum: 1605000.0,
      retentionBalanceRemaining: 1605000.0,
      status: "COMMITTEE_INSPECTED",
      handoverNotes: "Physical canopy structure complete. Snag list issued for immediate rectification by specialized trades.",
      contractorRepresentative: "Eng. Dawit Tadesse (Project Manager)",
      supervisingConsultant: "Eng. Petros Hailu (Resident Engineer)",
      employerRepresentative: "Ato Tsegaye Alemayehu (Client Representative)",
      authorityRepresentative: "Ato Yohannes Geda (Anbessa City Bus Enterprise)",
      contractId: megenagnaContract.id,
      projectId: megenagnaContract.projectId,
      snags: [
        {
          itemNo: 1,
          description: "Seal polycarbonate roof skylight joints with UV-resistant structural silicone sealant.",
          location: "North Canopy Grid 4-8",
          responsibleTrade: "FINISHING",
          targetRectificationDate: new Date("2026-10-25"),
          status: "IN_PROGRESS",
        },
        {
          itemNo: 2,
          description: "Install anti-slip tactile ceramic paving tiles at bus boarding curb access ramps.",
          location: "Gates 1 to 6",
          responsibleTrade: "FINISHING",
          targetRectificationDate: new Date("2026-10-31"),
          status: "PENDING",
        },
        {
          itemNo: 3,
          description: "Complete earthing continuity test for bus platform public address loudspeaker system.",
          location: "Platform Control Center",
          responsibleTrade: "ELECTRICAL",
          targetRectificationDate: new Date("2026-11-05"),
          status: "PENDING",
        },
      ],
    },
  ];

  for (const cert of certificatesData) {
    const { snags, ...certPayload } = cert;

    const sec = generateDocumentSecurityHash({
      referenceNumber: cert.certificateNo,
      documentType: "MODEL_TOC_01",
      title: `Substantial Completion Taking-Over • ${cert.takingOverScope}`,
      department: "PROJECT_CONTRACTS",
      issueDate: cert.substantialCompletionDate,
      projectId: cert.projectId || undefined,
      totalValuation: cert.retention50ReleaseSum,
    });

    const createdCert = await prisma.takingOverCertificate.upsert({
      where: { certificateNo: cert.certificateNo },
      update: {
        ...certPayload,
        securityHash: sec.sha256Hash,
      },
      create: {
        ...certPayload,
        securityHash: sec.sha256Hash,
      },
    });

    // Delete existing snags and re-insert
    await prisma.snagListItem.deleteMany({
      where: { takingOverCertificateId: createdCert.id },
    });

    for (const snag of snags) {
      await prisma.snagListItem.create({
        data: {
          ...snag,
          takingOverCertificateId: createdCert.id,
        },
      });
    }
  }

  console.log("Seeded Taking-Over Certificates & Snagging Lists successfully.");
}

main()
  .catch((e) => {
    console.error("Seeding error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

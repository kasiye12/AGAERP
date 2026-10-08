import { PrismaClient } from "@prisma/client";
import crypto from "crypto";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Subcontracts, Disposals, and Organization Hierarchy...");

  // 1. Fetch reference projects and subcontractors
  const awashProject = await prisma.project.findUnique({
    where: { code: "PRJ-AWASH-01" },
  });
  const awashContract = await prisma.contract.findUnique({
    where: { contractNo: "CON-2023-001" },
  });

  const boleProject = await prisma.project.findUnique({
    where: { code: "PRJ-ADDIS-15" },
  });
  const boleContract = await prisma.contract.findUnique({
    where: { contractNo: "CON-2024-002" },
  });

  if (!awashProject || !boleProject) {
    console.error("Required projects PRJ-AWASH-01 or PRJ-ADDIS-15 not found.");
    return;
  }

  // Find or create subcontractors
  let sub1 = await prisma.subContractor.findFirst({
    where: { projectId: awashProject.id },
  });
  if (!sub1) {
    sub1 = await prisma.subContractor.create({
      data: {
        name: "Awash Structural Steel & Rebar Fab",
        trade: "Reinforced Concrete & Steel",
        agreementDate: new Date("2026-01-15T00:00:00Z"),
        status: "ACTIVE",
        tinNumber: "0028194710",
        vatNumber: "VAT-884920",
        contractSum: 18500000.0,
        projectId: awashProject.id,
      },
    });
  }

  let sub2 = await prisma.subContractor.findFirst({
    where: { projectId: boleProject.id },
  });
  if (!sub2) {
    sub2 = await prisma.subContractor.create({
      data: {
        name: "Bole Asphalt & Surfacing Works PLC",
        trade: "Asphalt Paving & Roadworks",
        agreementDate: new Date("2026-02-10T00:00:00Z"),
        status: "ACTIVE",
        tinNumber: "0019283745",
        vatNumber: "VAT-992817",
        contractSum: 24600000.0,
        projectId: boleProject.id,
      },
    });
  }

  // ==========================================
  // A. SEED SUBCONTRACT AGREEMENTS (FORM MODEL SUB-01)
  // ==========================================

  const agr1Hash = crypto
    .createHash("sha256")
    .update("SUB-2026-AGR-0001:Awash:REINFORCED_CONCRETE:18500000:OF/TNT/CON/065")
    .digest("hex");

  const agr1 = await prisma.subcontractAgreement.upsert({
    where: { agreementNo: "SUB-2026-AGR-0001" },
    update: {},
    create: {
      agreementNo: "SUB-2026-AGR-0001",
      formCode: "MODEL SUB-01",
      docRef: "OF/TNT/CON/065",
      issueNo: "01 • 2026",
      title: "Subcontract Agreement for Supply, Fabrication & Fixing of High-Tensile Deformed Rebar",
      subContractorId: sub1.id,
      projectId: awashProject.id,
      contractId: awashContract?.id,
      tradeCategory: "REINFORCED_CONCRETE",
      scopeOfWork:
        "Comprehensive supply, bending, transport, and fixing of 850 metric tons of ASTM A615 Grade 60 high-tensile deformed reinforcing bars for Pier Stems P1-P4, Abutments A1-A2, and Superstructure Post-Tensioned Box Girders. Subcontractor must comply strictly with FIDIC Subcontract terms and TNT QA/QC testing protocols.",
      locationChainage: "Km 14+200 to Km 14+580 / River Crossing Substructure",
      agreementDate: new Date("2026-01-20T10:00:00Z"),
      commencedDate: new Date("2026-02-01T08:00:00Z"),
      completionDeadline: new Date("2026-11-30T17:00:00Z"),
      contractSum: 18500000.0,
      advancePaymentPercent: 15.0,
      advancePaymentSum: 2775000.0,
      advanceGuaranteeRef: "CBO-APG-CPO-2026-0988",
      retentionPercent: 5.0,
      defectsLiabilityMonths: 12,
      performanceBondPercent: 10.0,
      liquidatedDamagesPerDay: 5000.0,
      disputeResolutionMode: "DAB_FIDIC_SUB",
      status: "APPROVED_ACTIVE",
      managingDirectorSign: "Ato Tibebe Zerihun (TNT Managing Director)",
      commercialDirectorSign: "Eng. Dawit Tadesse (TNT Commercial Director)",
      subcontractorDirectorSign: "Ato Teshome Bekele (Managing Director, Awash Structural Steel)",
      residentEngineerWitness: "Eng. Fikru Haile (Supervising Engineer Witness)",
      signedDate: new Date("2026-01-20T14:30:00Z"),
      securityHash: agr1Hash,
      remarks: "Fully executed under FIDIC Conditions of Subcontract for Construction (2011 First Edition).",
    },
  });

  // Seed Rate Schedule for Agreement 1
  await prisma.subcontractRateSchedule.deleteMany({ where: { agreementId: agr1.id } });
  await prisma.subcontractRateSchedule.createMany({
    data: [
      {
        agreementId: agr1.id,
        itemNo: "1.1",
        workDescription: "High-Tensile Deformed Rebar Ø20mm-Ø32mm for Pier P2/P3 Stems & Footings",
        scopeOfWork: "Cutting, bending, hoisting, placement and tie-wiring as per BBS DWG-STR-044",
        unit: "ton",
        unitRate: 21800.0,
        estimatedQuantity: 550.0,
        totalAmount: 11990000.0,
        remarks: "Tested to ASTM A615 yield strength ≥ 420 MPa",
        approvalStatus: "APPROVED",
      },
      {
        agreementId: agr1.id,
        itemNo: "1.2",
        workDescription: "High-Tensile Deformed Rebar Ø12mm-Ø16mm for Shear Stirrups & Deck Slab",
        scopeOfWork: "Bending and secure installation of shear links with approved plastic spacer chairs",
        unit: "ton",
        unitRate: 21700.0,
        estimatedQuantity: 300.0,
        totalAmount: 6510000.0,
        remarks: "Includes spacer blocks and tying wire 1.6mm",
        approvalStatus: "APPROVED",
      },
    ],
  });

  // Seed Take-off Sheet for Agreement 1
  await prisma.subcontractTakeOff.deleteMany({ where: { agreementId: agr1.id } });
  await prisma.subcontractTakeOff.createMany({
    data: [
      {
        agreementId: agr1.id,
        sheetNo: "TK-2026-001",
        description: "Pier Stem P2 Main Vertical Rebar Cage (48x Ø32mm bars)",
        locationChainage: "Km 14+350 / Pier P2",
        structureElement: "Pier Stem P2",
        length: 14.5,
        width: 3.2,
        height: 8.4,
        quantity: 389.76,
        unit: "m3",
        boqRef: "BOQ Cl. 3.04(a)",
        verifiedBy: "Eng. Yared Tesfaye (Field Quantity Surveyor)",
      },
    ],
  });

  // Seed Performance Evaluation for Agreement 1
  await prisma.subcontractPerformanceEvaluation.deleteMany({ where: { agreementId: agr1.id } });
  await prisma.subcontractPerformanceEvaluation.create({
    data: {
      agreementId: agr1.id,
      evalPeriod: "Q1-Q2 2026 Progress Review",
      outputRating: 5,
      qualityRating: 5,
      manpowerAdequacy: true,
      manpowerRating: 4,
      honestyRating: 5,
      supervisionRating: 4,
      taxComplianceType: "VAT_REGISTERED",
      overallScore: 4.6,
      status: "APPROVED",
      evaluatedBy: "Eng. Dawit Tadesse (TNT Project Manager)",
      approvedBy: "Eng. Fikru Haile (Resident Engineer / Consultant)",
      remarks: "Exceptional rebar placement precision and 0 bar fabrication rejections during AEC inspections.",
    },
  });

  // Subcontract Agreement #2: Bole Road Corridor Asphalt Surfacing
  const agr2Hash = crypto
    .createHash("sha256")
    .update("SUB-2026-AGR-0002:Bole:ASPHALT_SURFACING:24600000:OF/TNT/CON/065")
    .digest("hex");

  const agr2 = await prisma.subcontractAgreement.upsert({
    where: { agreementNo: "SUB-2026-AGR-0002" },
    update: {},
    create: {
      agreementNo: "SUB-2026-AGR-0002",
      formCode: "MODEL SUB-01",
      docRef: "OF/TNT/CON/065",
      issueNo: "01 • 2026",
      title: "Subcontract Agreement for Asphalt Concrete Binder & Wearing Course Surfacing",
      subContractorId: sub2.id,
      projectId: boleProject.id,
      contractId: boleContract?.id,
      tradeCategory: "ASPHALT_SURFACING",
      scopeOfWork:
        "Execution of bituminous prime coat MC-30, 60mm dense bitumen macadam binder course, and 50mm asphalt concrete wearing course (Penetration Grade 60/70) across dual carriageway sections Km 0+000 to Km 5+800.",
      locationChainage: "Km 0+000 to Km 5+800 / Bole Road Dual Carriageway",
      agreementDate: new Date("2026-02-15T11:00:00Z"),
      commencedDate: new Date("2026-03-01T08:00:00Z"),
      completionDeadline: new Date("2026-10-31T17:00:00Z"),
      contractSum: 24600000.0,
      advancePaymentPercent: 15.0,
      advancePaymentSum: 3690000.0,
      advanceGuaranteeRef: "AIB-APG-CPO-2026-1442",
      retentionPercent: 5.0,
      defectsLiabilityMonths: 12,
      performanceBondPercent: 10.0,
      liquidatedDamagesPerDay: 6000.0,
      disputeResolutionMode: "DAB_FIDIC_SUB",
      status: "APPROVED_ACTIVE",
      managingDirectorSign: "Ato Tibebe Zerihun (TNT Managing Director)",
      commercialDirectorSign: "Eng. Dawit Tadesse (TNT Commercial Director)",
      subcontractorDirectorSign: "Ato Mulatu Assefa (General Manager, Bole Paving)",
      residentEngineerWitness: "Eng. Fikru Haile (Supervising Engineer Witness)",
      signedDate: new Date("2026-02-15T15:00:00Z"),
      securityHash: agr2Hash,
      remarks: "Back-to-back FIDIC Red Book 1999 Clause 4.4 and Subcontract 2011 conditions.",
    },
  });

  // Seed Rate Schedule for Agreement 2
  await prisma.subcontractRateSchedule.deleteMany({ where: { agreementId: agr2.id } });
  await prisma.subcontractRateSchedule.createMany({
    data: [
      {
        agreementId: agr2.id,
        itemNo: "2.1",
        workDescription: "Asphalt Concrete Wearing Course (50mm compacted, Marshall Stability ≥ 9 kN)",
        scopeOfWork: "Paving with tracked asphalt paver, pneumatic tire & steel tandem compaction",
        unit: "m2",
        unitRate: 420.0,
        estimatedQuantity: 40000.0,
        totalAmount: 16800000.0,
        remarks: "ERA Division 5000 standard specifications",
        approvalStatus: "APPROVED",
      },
      {
        agreementId: agr2.id,
        itemNo: "2.2",
        workDescription: "Dense Bitumen Macadam Binder Course (60mm compacted thickness)",
        scopeOfWork: "Hot mix asphalt batching, hauling in insulated tippers, mechanical laying",
        unit: "m2",
        unitRate: 390.0,
        estimatedQuantity: 20000.0,
        totalAmount: 7800000.0,
        remarks: "Bitumen content 4.5% - 5.2% by total mix weight",
        approvalStatus: "APPROVED",
      },
    ],
  });

  // Seed Take-off Sheet for Agreement 2
  await prisma.subcontractTakeOff.deleteMany({ where: { agreementId: agr2.id } });
  await prisma.subcontractTakeOff.createMany({
    data: [
      {
        agreementId: agr2.id,
        sheetNo: "TK-2026-002",
        description: "Carriageway Left Lane Binder Course Km 1+200 to Km 2+800",
        locationChainage: "Km 1+200 - Km 2+800",
        structureElement: "Main Carriageway Bituminous Layer",
        length: 1600.0,
        width: 7.2,
        height: 0.06,
        quantity: 691.2,
        unit: "m3",
        boqRef: "BOQ Cl. 5.02",
        verifiedBy: "Eng. Yared Tesfaye (Field Quantity Surveyor)",
      },
    ],
  });

  // Seed Performance Evaluation for Agreement 2
  await prisma.subcontractPerformanceEvaluation.deleteMany({ where: { agreementId: agr2.id } });
  await prisma.subcontractPerformanceEvaluation.create({
    data: {
      agreementId: agr2.id,
      evalPeriod: "Q1 2026 Interim Audit",
      outputRating: 4,
      qualityRating: 4,
      manpowerAdequacy: true,
      manpowerRating: 4,
      honestyRating: 5,
      supervisionRating: 4,
      taxComplianceType: "VAT_REGISTERED",
      overallScore: 4.2,
      status: "APPROVED",
      evaluatedBy: "Eng. Dawit Tadesse (TNT Project Manager)",
      approvedBy: "Eng. Fikru Haile (Resident Engineer / Consultant)",
      remarks: "Good rideability index and coring tests confirmed 99.2% Marshall density compliance.",
    },
  });

  console.log("Seeded Canonical Subcontract Agreements: SUB-2026-AGR-0001 & SUB-2026-AGR-0002");

  // ==========================================
  // B. SEED MATERIAL & ASSET DISPOSAL RECORDS (FORM MODEL MD-01)
  // ==========================================

  const disp1Hash = crypto
    .createHash("sha256")
    .update("DISP-2026-ACT-0001:Plywood:CONSUMABLE_MATERIAL:145000:OF/TNT/MAT/035")
    .digest("hex");

  await prisma.disposalRecord.upsert({
    where: { disposalNo: "DISP-2026-ACT-0001" },
    update: {},
    create: {
      disposalNo: "DISP-2026-ACT-0001",
      formCode: "MODEL MD-01",
      docRef: "OF/TNT/MAT/035",
      issueNo: "01 • 2026",
      itemCategory: "CONSUMABLE_MATERIAL",
      itemName: "Scrap Formwork Marine Plywood Offcuts & Warped Timber Scantlings",
      quantity: 450.0,
      uom: "pcs",
      acquisitionCost: 315000.0,
      bookValue: 185000.0,
      conditionReason: "OBSOLETE_SURPLUS",
      disposalMethod: "PUBLIC_AUCTION_SALE",
      committeeRecommendation:
        "Materials surveyed at Central Yard Depot have undergone > 6 concrete pour cycles and exhibit delamination, warping, and oil-soaking beyond structural re-use. The Disposal Committee recommends condemnation and public auction sale as secondary firewood/packing scrap.",
      committeeChairperson: "Ato Dereje Alemu (Disposal Committee Chair)",
      technicalInspector: "Eng. Yared Tesfaye (Chief Technical Inspector)",
      financeRepresentative: "Ato Solomon Kebede (Finance Representative)",
      internalAuditWitness: "W/ro Bethlehem Girma (Internal Audit Witness)",
      boardApprovalStatus: "EXECUTED_ARCHIVED",
      reservePrice: 120000.0,
      realizedSalePrice: 145000.0,
      buyerName: "Addis Recycled Wood Crafts Cooperative",
      buyerTin: "0048291032",
      netDisposalProfitLoss: -40000.0, // Realized 145k - Book Value 185k
      disposalDate: new Date("2026-08-20T10:00:00Z"),
      executedDate: new Date("2026-08-28T16:00:00Z"),
      stockBalanceDeducted: true,
      securityHash: disp1Hash,
      remarks: "Auction tender announced in The Ethiopian Herald on August 10, 2026. Funds remitted to CBE operating account.",
    },
  });

  const disp2Hash = crypto
    .createHash("sha256")
    .update("DISP-2026-ACT-0002:Bucket:HEAVY_MACHINERY:395000:OF/TNT/MAT/035")
    .digest("hex");

  await prisma.disposalRecord.upsert({
    where: { disposalNo: "DISP-2026-ACT-0002" },
    update: {},
    create: {
      disposalNo: "DISP-2026-ACT-0002",
      formCode: "MODEL MD-01",
      docRef: "OF/TNT/MAT/035",
      issueNo: "01 • 2026",
      itemCategory: "HEAVY_MACHINERY",
      itemName: "CAT 320D Excavator Heavy Rock Bucket & Worn Track Link Assembly (Asset TNT-EQ-EX01-ACC)",
      serialOrPlateNo: "SER-CAT-BKT-9941 / PLATE-TNT-3104",
      quantity: 2.0,
      uom: "sets",
      acquisitionCost: 780000.0,
      bookValue: 340000.0,
      conditionReason: "DAMAGED_BEYOND_REPAIR",
      disposalMethod: "PUBLIC_AUCTION_SALE",
      committeeRecommendation:
        "Bucket side cutters fractured with severe ear-hole ovality; track links worn past 100% service limits. Repair quotation exceeds replacement residual cost. Disposal committee recommends scrap auction to certified steel re-rolling mill.",
      committeeChairperson: "Ato Dereje Alemu (Disposal Committee Chair)",
      technicalInspector: "Eng. Yared Tesfaye (Chief Technical Inspector)",
      financeRepresentative: "Ato Solomon Kebede (Finance Representative)",
      internalAuditWitness: "W/ro Bethlehem Girma (Internal Audit Witness)",
      boardApprovalStatus: "EXECUTED_ARCHIVED",
      reservePrice: 280000.0,
      realizedSalePrice: 395000.0,
      buyerName: "Akaki Metal & Scrap Foundry PLC",
      buyerTin: "0019283741",
      netDisposalProfitLoss: 55000.0, // Realized 395k - Book Value 340k
      disposalDate: new Date("2026-09-05T10:00:00Z"),
      executedDate: new Date("2026-09-18T14:30:00Z"),
      stockBalanceDeducted: true,
      securityHash: disp2Hash,
      remarks: "Sale proceed realized at +55,000 ETB premium above Net Book Value. Plant register updated.",
    },
  });

  console.log("Seeded Canonical Disposals: DISP-2026-ACT-0001 & DISP-2026-ACT-0002");

  // ==========================================
  // C. SEED ORGANIZATIONAL STRUCTURE (FORM MODEL OM-01)
  // ==========================================

  const orgUnits = [
    {
      code: "CORP-BOD",
      name: "Board of Directors",
      nameAmharic: "የዳይሬክተሮች ቦርድ",
      unitType: "BOARD",
      headPosition: "Board Chairman",
      headEmployeeName: "Eng. Tadesse Haile (Board Chair)",
      totalStaffCount: 7,
      orderIndex: 1,
      description: "Supreme governing organ of TNT Construction & Trading.",
    },
    {
      code: "CORP-MD",
      name: "Office of the Managing Director & CEO",
      nameAmharic: "የዋና ስራ አስኪያጅ ጽህፈት ቤት",
      unitType: "EXECUTIVE_OFFICE",
      headPosition: "Managing Director",
      headEmployeeName: "Ato Tibebe Zerihun (Managing Director)",
      totalStaffCount: 12,
      orderIndex: 2,
      description: "Executive strategic leadership and overall corporate stewardship.",
    },
    {
      code: "DIV-ENG",
      name: "Engineering & Project Delivery Division",
      nameAmharic: "የኢንጂነሪንግና ፕሮጀክቶች መምሪያ",
      unitType: "DIVISION",
      headPosition: "Technical & Operations Director",
      headEmployeeName: "Eng. Dawit Tadesse (Technical Director)",
      totalStaffCount: 145,
      orderIndex: 3,
      description: "Civil, structural, roadworks and infrastructure project delivery.",
    },
    {
      code: "DIV-EQP",
      name: "Heavy Machinery & Fleet Logistics Division",
      nameAmharic: "ከባድ ማሽነሪዎችና ትራንስፖርት መምሪያ",
      unitType: "DIVISION",
      headPosition: "Equipment & Fleet Director",
      headEmployeeName: "Eng. Mesfin Assefa (Equipment Director)",
      totalStaffCount: 88,
      orderIndex: 4,
      description: "Heavy plant mobilization, maintenance workshops, bowsers and dispatch.",
    },
    {
      code: "DIV-SCM",
      name: "Procurement & Supply Chain Division",
      nameAmharic: "ግዢና እቃ ግምጃ ቤት መምሪያ",
      unitType: "DIVISION",
      headPosition: "Supply Chain Director",
      headEmployeeName: "Ato Dereje Alemu (Supply Chain Director)",
      totalStaffCount: 42,
      orderIndex: 5,
      description: "Local procurement, import LCs, central stores and material testing.",
    },
    {
      code: "DIV-FIN",
      name: "Finance, Treasury & Commercial Division",
      nameAmharic: "ፋይናንስ፣ ግምጃ ቤትና ንግድ መምሪያ",
      unitType: "DIVISION",
      headPosition: "Chief Financial Officer (CFO)",
      headEmployeeName: "Ato Solomon Kebede (Finance Director)",
      totalStaffCount: 36,
      orderIndex: 6,
      description: "IFRS accounting, general ledger, FIDIC commercial IPCs and tax remittance.",
    },
    {
      code: "DIV-HRM",
      name: "Human Capital, HSE & Corporate Services",
      nameAmharic: "የሰው ኃይል፣ ደህንነትና ጠቅላላ አገልግሎት",
      unitType: "DIVISION",
      headPosition: "HR & Corporate Services Director",
      headEmployeeName: "W/ro Tigist Mengistu (HR Director)",
      totalStaffCount: 65,
      orderIndex: 7,
      description: "Workforce talent, statutory payroll, occupational health, and site camp facilities.",
    },
  ];

  for (const unit of orgUnits) {
    await prisma.organizationUnit.upsert({
      where: { code: unit.code },
      update: unit,
      create: unit,
    });
  }

  // ==========================================
  // D. SEED SALARY GRADE SCALES (FORM MODEL OM-02)
  // ==========================================

  const gradeScales = [
    {
      gradeCode: "GRADE-X",
      gradeName: "Grade X - Executive Leadership & C-Suite",
      gradeNameAmharic: "ደረጃ 10 - ስራ አስፈፃሚ አመራር",
      minimumSalary: 110000.0,
      midpointSalary: 140000.0,
      maximumSalary: 175000.0,
      transportAllowance: 15000.0,
      housingAllowance: 25000.0,
      communicationAllowance: 5000.0,
      minExperienceYears: 15,
      minimumEducation: "Master's Degree / Professional PE Licensure",
      competencyProfile: "Corporate governance, executive strategy, enterprise financial risk management.",
      orderIndex: 1,
    },
    {
      gradeCode: "GRADE-IX",
      gradeName: "Grade IX - Senior Project Managers & Chief Specialists",
      gradeNameAmharic: "ደረጃ 9 - ከፍተኛ የፕሮጀክት ስራ አስኪያጆች",
      minimumSalary: 75000.0,
      midpointSalary: 95000.0,
      maximumSalary: 120000.0,
      transportAllowance: 10000.0,
      housingAllowance: 18000.0,
      communicationAllowance: 3500.0,
      minExperienceYears: 12,
      minimumEducation: "BSc / MSc in Civil Engineering or Construction Management",
      competencyProfile: "Large-scale infrastructure delivery, FIDIC Red Book administration, CPM scheduling.",
      orderIndex: 2,
    },
    {
      gradeCode: "GRADE-VIII",
      gradeName: "Grade VIII - Resident Engineers & Department Heads",
      gradeNameAmharic: "ደረጃ 8 - መምሪያ ኃላፊዎችና ሳይት መሐንዲሶች",
      minimumSalary: 55000.0,
      midpointSalary: 70000.0,
      maximumSalary: 88000.0,
      transportAllowance: 7500.0,
      housingAllowance: 12000.0,
      communicationAllowance: 2500.0,
      minExperienceYears: 9,
      minimumEducation: "BSc in Engineering, Accounting or Supply Chain",
      competencyProfile: "Site leadership, technical specifications compliance, financial variance auditing.",
      orderIndex: 3,
    },
    {
      gradeCode: "GRADE-VII",
      gradeName: "Grade VII - Senior Site Engineers & Plant Superintendents",
      gradeNameAmharic: "ደረጃ 7 - ከፍተኛ የሳይት መሐንዲሶችና የፕላንት ኃላፊዎች",
      minimumSalary: 40000.0,
      midpointSalary: 52000.0,
      maximumSalary: 65000.0,
      transportAllowance: 5000.0,
      housingAllowance: 8000.0,
      communicationAllowance: 2000.0,
      minExperienceYears: 6,
      minimumEducation: "BSc in Engineering or Technology",
      competencyProfile: "Structural execution, heavy plant fleet uptime management, quality inspections.",
      orderIndex: 4,
    },
    {
      gradeCode: "GRADE-VI",
      gradeName: "Grade VI - Quantity Surveyors, Senior Accountants & Specialists",
      gradeNameAmharic: "ደረጃ 6 - ኳንቲቲ ሰርቬየሮችና ከፍተኛ አካውንታንቶች",
      minimumSalary: 30000.0,
      midpointSalary: 38000.0,
      maximumSalary: 48000.0,
      transportAllowance: 3500.0,
      housingAllowance: 5000.0,
      communicationAllowance: 1500.0,
      minExperienceYears: 4,
      minimumEducation: "BSc Degree in QS, Civil Eng, Accounting or HR",
      competencyProfile: "BOQ take-offs, double-entry GL reconciliation, payroll calculation under Proc. 979/2016.",
      orderIndex: 5,
    },
    {
      gradeCode: "GRADE-V",
      gradeName: "Grade V - Junior Engineers, Surveyors & Head Storekeepers",
      gradeNameAmharic: "ደረጃ 5 - ጀማሪ መሐንዲሶችና ዋና ስቶር ኪፐሮች",
      minimumSalary: 20000.0,
      midpointSalary: 26000.0,
      maximumSalary: 33000.0,
      transportAllowance: 2200.0,
      housingAllowance: 3500.0,
      communicationAllowance: 1000.0,
      minExperienceYears: 2,
      minimumEducation: "BSc Degree or Advanced Diploma (Level V)",
      competencyProfile: "Topographic surveying, warehouse perpetual inventory, CAD drawings interpretation.",
      orderIndex: 6,
    },
    {
      gradeCode: "GRADE-IV",
      gradeName: "Grade IV - Master Mechanics & Heavy Machinery Operators",
      gradeNameAmharic: "ደረጃ 4 - ማስተር ሜካኒኮችና ከባድ ማሽነሪ ኦፕሬተሮች",
      minimumSalary: 14000.0,
      midpointSalary: 18000.0,
      maximumSalary: 23000.0,
      transportAllowance: 2200.0,
      housingAllowance: 2500.0,
      communicationAllowance: 500.0,
      minExperienceYears: 3,
      minimumEducation: "TVET Level III / IV & Heavy Machinery Driving Licensure",
      competencyProfile: "Hydraulic diagnosis, bulldozer/excavator operation, preventative maintenance.",
      orderIndex: 7,
    },
    {
      gradeCode: "GRADE-III",
      gradeName: "Grade III - Heavy Tipper Drivers, Logistics Clerks & Technicians",
      gradeNameAmharic: "ደረጃ 3 - የከባድ መኪና ሾፌሮችና ቴክኒሻኖች",
      minimumSalary: 9000.0,
      midpointSalary: 12000.0,
      maximumSalary: 15000.0,
      transportAllowance: 2200.0,
      housingAllowance: 1500.0,
      communicationAllowance: 0.0,
      minExperienceYears: 2,
      minimumEducation: "TVET Certificate / Commercial Heavy Driver License (ህዝብ 1/ ደረቅ 3)",
      competencyProfile: "Long-haul quarry hauling, waybill recording, safe defensive driving.",
      orderIndex: 8,
    },
    {
      gradeCode: "GRADE-II",
      gradeName: "Grade II - Security Guards, Camp Staff & Skilled Tradesmen",
      gradeNameAmharic: "ደረጃ 2 - ጥበቃ፣ ካምፕ ሰራተኞችና ባለሙያ ሰራተኞች",
      minimumSalary: 6000.0,
      midpointSalary: 8000.0,
      maximumSalary: 10500.0,
      transportAllowance: 1500.0,
      housingAllowance: 1000.0,
      communicationAllowance: 0.0,
      minExperienceYears: 1,
      minimumEducation: "10th / 12th Grade Completion & Security Training",
      competencyProfile: "Access control, equipment depot security, carpentry/masonry trade skills.",
      orderIndex: 9,
    },
    {
      gradeCode: "GRADE-I",
      gradeName: "Grade I - Entry-Level Site Operatives & General Labor",
      gradeNameAmharic: "ደረጃ 1 - የቀን ሰራተኞችና ጠቅላላ ጉልበት ሰራተኞች",
      minimumSalary: 4500.0,
      midpointSalary: 5500.0,
      maximumSalary: 7000.0,
      transportAllowance: 1000.0,
      housingAllowance: 800.0,
      communicationAllowance: 0.0,
      minExperienceYears: 0,
      minimumEducation: "Basic literacy & site safety orientation",
      competencyProfile: "Excavation trenching, concrete aggregate handling, physical stamina.",
      orderIndex: 10,
    },
  ];

  for (const grade of gradeScales) {
    await prisma.salaryGradeScale.upsert({
      where: { gradeCode: grade.gradeCode },
      update: grade,
      create: grade,
    });
  }

  console.log("Seeded Organizational Hierarchy & 10-Tier Salary Grade Scales!");
}

main()
  .catch((e) => {
    console.error("Error seeding subcontracts and disposals:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

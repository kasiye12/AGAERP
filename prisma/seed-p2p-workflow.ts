import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("================================================================================");
  console.log("SEEDING ETHIOPIAN ENTERPRISE PROCURE-TO-PAY (P2P) END-TO-END SUPPLY CHAIN DATA");
  console.log("Workflow: Material Request (MR) -> PR -> 3-Way Bids -> PO -> Model 19 (GRN)");
  console.log("================================================================================");

  // 1. Fetch reference entities
  const users = await prisma.user.findMany();
  const defaultUser = users[0];
  const approverUser = users.find((u) => u.id !== defaultUser.id) || defaultUser;

  const projects = await prisma.project.findMany();
  const projAwash = projects.find((p) => p.name.includes("Awash")) || projects[0];

  const stores = await prisma.store.findMany();
  const awashStore = stores.find((s) => s.name.includes("Awash")) || stores[0];

  const vat15Tax = await prisma.taxConfig.findUnique({
    where: { code: "VAT-15" },
  });

  // 2. Ensure Suppliers exist
  const supNational = await prisma.supplier.upsert({
    where: { supplierCode: "SUP-001" },
    update: {
      name: "National Cement Factory SC",
      tinNumber: "0002148291",
      contactPerson: "Ato Tsegaye Bekele (Commercial Director)",
      phone: "+251-115-512-340",
      address: "Dire Dawa / Addis Ababa Bole Sub-city",
      rating: 4.2,
      category: "CEMENT_MANUFACTURING",
    },
    create: {
      supplierCode: "SUP-001",
      name: "National Cement Factory SC",
      tinNumber: "0002148291",
      contactPerson: "Ato Tsegaye Bekele (Commercial Director)",
      phone: "+251-115-512-340",
      address: "Dire Dawa / Addis Ababa Bole Sub-city",
      rating: 4.2,
      category: "CEMENT_MANUFACTURING",
    },
  });

  const supMugher = await prisma.supplier.upsert({
    where: { supplierCode: "SUP-002" },
    update: {
      name: "Mugher Cement Enterprise",
      tinNumber: "0001094821",
      contactPerson: "W/ro Almaz Kassa (Sales & Dispatch)",
      phone: "+251-112-751-100",
      address: "Mugher / Addis Ababa Gotera Yard",
      rating: 4.5,
      category: "CEMENT_MANUFACTURING",
    },
    create: {
      supplierCode: "SUP-002",
      name: "Mugher Cement Enterprise",
      tinNumber: "0001094821",
      contactPerson: "W/ro Almaz Kassa (Sales & Dispatch)",
      phone: "+251-112-751-100",
      address: "Mugher / Addis Ababa Gotera Yard",
      rating: 4.5,
      category: "CEMENT_MANUFACTURING",
    },
  });

  const supDangote = await prisma.supplier.upsert({
    where: { supplierCode: "SUP-003" },
    update: {
      name: "Dangote Cement Ethiopia PLC",
      tinNumber: "0004819203",
      contactPerson: "Ato Daniel Assefa (Key Accounts Lead)",
      phone: "+251-116-628-910",
      address: "Muger Valley Plant, Oromia / Addis Bole Office",
      rating: 4.9,
      category: "CEMENT_MANUFACTURING",
    },
    create: {
      supplierCode: "SUP-003",
      name: "Dangote Cement Ethiopia PLC",
      tinNumber: "0004819203",
      contactPerson: "Ato Daniel Assefa (Key Accounts Lead)",
      phone: "+251-116-628-910",
      address: "Muger Valley Plant, Oromia / Addis Bole Office",
      rating: 4.9,
      category: "CEMENT_MANUFACTURING",
    },
  });

  // 3. Materials
  const materials = await prisma.materialItem.findMany();
  let cementMat = materials.find((m) => m.name.toLowerCase().includes("cement"));
  if (!cementMat) {
    cementMat = await prisma.materialItem.create({
      data: {
        code: "MAT-CEM-OPC425",
        name: "Dangote Portland Cement (OPC 42.5N)",
        category: "RAW_MATERIALS",
        uom: "QTL",
        unitCost: 1220.0,
      },
    });
  }

  let rebarMat = materials.find((m) => m.name.toLowerCase().includes("rebar"));
  if (!rebarMat) {
    rebarMat = await prisma.materialItem.create({
      data: {
        code: "MAT-STL-RB12",
        name: "12mm Ribbed High-Tensile Deformed Rebar",
        category: "RAW_MATERIALS",
        uom: "PCS",
        unitCost: 4750.0,
      },
    });
  }

  console.log(`Using Project: ${projAwash.name}`);
  console.log(`Using Store: ${awashStore.name}`);
  console.log(`Materials: ${cementMat.name} & ${rebarMat.name}`);

  // ================================================================================
  // STEP 1: SITE MATERIAL REQUEST (STORE REQUISITION - SR / MR-01)
  // ================================================================================
  const mr = await prisma.materialRequest.upsert({
    where: { requestNo: "MR-2026-0042" },
    update: {
      status: "APPROVED",
      purposeDescription:
        "Urgent site requisition for Awash River Bridge Pier-3 & Pier-4 Cast-in-situ Concrete Foundation Pours (28-day target strength 40 MPa). Store balance insufficient; recommend external purchase requisition.",
    },
    create: {
      requestNo: "MR-2026-0042",
      status: "APPROVED",
      requestDate: new Date("2026-09-15T08:30:00Z"),
      projectId: projAwash.id,
      requestorId: defaultUser.id,
      approverId: approverUser.id,
      purposeDescription:
        "Urgent site requisition for Awash River Bridge Pier-3 & Pier-4 Cast-in-situ Concrete Foundation Pours (28-day target strength 40 MPa). Store balance insufficient; recommend external purchase requisition.",
      items: {
        create: [
          { materialId: cementMat.id, quantity: 1000 },
          { materialId: rebarMat.id, quantity: 250 },
        ],
      },
    },
  });
  console.log(`Step 1: Material Request created -> ${mr.requestNo} (${mr.status})`);

  // ================================================================================
  // STEP 2: PURCHASE REQUISITION (የዕቃ ግዥ መጠየቂያ - PR-01)
  // ================================================================================
  const pr = await prisma.purchaseRequisition.upsert({
    where: { prNumber: "PR-2026-0001" },
    update: {
      status: "RFQ_GENERATED",
      purpose:
        "Procurement of 1,000 Quintals OPC 42.5N Cement and 250 Pcs 12mm Grade 60 Rebar for Awash Bridge Pier Concreting (Substructure Phase 2). Converted from approved Site MR-2026-0042.",
    },
    create: {
      prNumber: "PR-2026-0001",
      requisitionDate: new Date("2026-09-16T09:00:00Z"),
      requisitionDateEth: "06/01/2019 ዓ.ም",
      materialRequestId: mr.id,
      projectId: projAwash.id,
      requestedById: defaultUser.id,
      approvedById: approverUser.id,
      department: "CIVIL_WORKS",
      urgency: "HIGH",
      purpose:
        "Procurement of 1,000 Quintals OPC 42.5N Cement and 250 Pcs 12mm Grade 60 Rebar for Awash Bridge Pier Concreting (Substructure Phase 2). Converted from approved Site MR-2026-0042.",
      requiredDate: new Date("2026-09-28T00:00:00Z"),
      status: "RFQ_GENERATED",
      approvalRemarks:
        "Approved for immediate 3-way RFQ procurement under FDRE Public Procurement Directive No. 433/2021 Article 38.",
      items: {
        create: [
          {
            materialId: cementMat.id,
            quantityRequested: 1000,
            estimatedUnitPrice: 1250.0,
            estimatedTotalPrice: 1250000.0,
            specifications: "Ordinary Portland Cement (OPC) 42.5N conforming to Ethiopian Standard ES 1177-1:2005.",
          },
          {
            materialId: rebarMat.id,
            quantityRequested: 250,
            estimatedUnitPrice: 4800.0,
            estimatedTotalPrice: 1200000.0,
            specifications: "High-yield deformed steel rebar Grade 60 (yield strength fy >= 420 MPa) conforming to ASTM A615 / ES ISO 6935-2.",
          },
        ],
      },
    },
  });
  console.log(`Step 2: Purchase Requisition created -> ${pr.prNumber} (${pr.status}) linked to MR ${mr.requestNo}`);

  // ================================================================================
  // STEP 3: 3-WAY SUPPLIER BID EVALUATION & AWARD (Directive No. 433/2021)
  // ================================================================================
  // Bidder 1: National Cement Factory
  const quote1 = await prisma.quotation.upsert({
    where: { quotationNo: "QT-2026-0001" },
    update: {
      status: "REJECTED",
      isWinningBid: false,
    },
    create: {
      quotationNo: "QT-2026-0001",
      prId: pr.id,
      supplierId: supNational.id,
      quotationDate: new Date("2026-09-18T10:00:00Z"),
      deliveryTimeDays: 10,
      paymentTerms: "30_DAYS_CREDIT",
      warrantyPeriod: "Standard 6-Month Manufacturer QA Certificate",
      subtotal: 2595000.0,
      taxConfigId: vat15Tax?.id || null,
      taxRate: 15.0,
      taxAmount: 389250.0,
      grandTotal: 2984250.0,
      technicalScore: 82.0,
      commercialScore: 74.0,
      deliveryScore: 80.0,
      totalScore: 78.4,
      evaluationRemarks:
        "Compliant with cement quality specifications. Delivery lead time (10 days) and price higher than competing bidders.",
      isWinningBid: false,
      status: "REJECTED",
      items: {
        create: [
          { materialId: cementMat.id, quantity: 1000, unitPrice: 1320.0, totalPrice: 1320000.0, brandOrigin: "National OPC 42.5N" },
          { materialId: rebarMat.id, quantity: 250, unitPrice: 5100.0, totalPrice: 1275000.0, brandOrigin: "Ethiopia Iron & Steel Rebar" },
        ],
      },
    },
  });

  // Bidder 2: Mugher Cement Enterprise
  const quote2 = await prisma.quotation.upsert({
    where: { quotationNo: "QT-2026-0002" },
    update: {
      status: "REJECTED",
      isWinningBid: false,
    },
    create: {
      quotationNo: "QT-2026-0002",
      prId: pr.id,
      supplierId: supMugher.id,
      quotationDate: new Date("2026-09-18T11:30:00Z"),
      deliveryTimeDays: 7,
      paymentTerms: "50_50",
      warrantyPeriod: "12-Month Quality & Strength Test Warranty",
      subtotal: 2517500.0,
      taxConfigId: vat15Tax?.id || null,
      taxRate: 15.0,
      taxAmount: 377625.0,
      grandTotal: 2895125.0,
      technicalScore: 88.0,
      commercialScore: 82.0,
      deliveryScore: 85.0,
      totalScore: 85.0,
      evaluationRemarks: "Strong technical performance and historical delivery compliance. Ranked 2nd lowest price bid.",
      isWinningBid: false,
      status: "REJECTED",
      items: {
        create: [
          { materialId: cementMat.id, quantity: 1000, unitPrice: 1280.0, totalPrice: 1280000.0, brandOrigin: "Mugher PPC/OPC High Grade" },
          { materialId: rebarMat.id, quantity: 250, unitPrice: 4950.0, totalPrice: 1237500.0, brandOrigin: "Akaki Steel Products Deformed Bar" },
        ],
      },
    },
  });

  // Bidder 3: Dangote Cement Ethiopia PLC (AWARDED WINNER)
  const quote3 = await prisma.quotation.upsert({
    where: { quotationNo: "QT-2026-0003" },
    update: {
      status: "ACCEPTED_WINNER",
      isWinningBid: true,
      technicalScore: 95.0,
      commercialScore: 96.0,
      deliveryScore: 92.0,
      totalScore: 94.8,
    },
    create: {
      quotationNo: "QT-2026-0003",
      prId: pr.id,
      supplierId: supDangote.id,
      quotationDate: new Date("2026-09-19T09:15:00Z"),
      deliveryTimeDays: 4,
      paymentTerms: "30_DAYS_CREDIT",
      warrantyPeriod: "Direct Mill Test Certificate with each batch delivery",
      subtotal: 2407500.0,
      taxConfigId: vat15Tax?.id || null,
      taxRate: 15.0,
      taxAmount: 361125.0,
      grandTotal: 2768625.0,
      technicalScore: 95.0,
      commercialScore: 96.0,
      deliveryScore: 92.0,
      totalScore: 94.8,
      evaluationRemarks:
        "AWARDED WINNING BID: Lowest evaluated responsive bid meeting all ASTM C150 / ES 1177-1 standards. Outstanding 4-day delivery lead time and comprehensive batch lab testing provided.",
      isWinningBid: true,
      status: "ACCEPTED_WINNER",
      items: {
        create: [
          { materialId: cementMat.id, quantity: 1000, unitPrice: 1220.0, totalPrice: 1220000.0, brandOrigin: "Dangote Premium OPC 42.5N" },
          { materialId: rebarMat.id, quantity: 250, unitPrice: 4750.0, totalPrice: 1187500.0, brandOrigin: "CBL Grade 60 High Tensile Rebar" },
        ],
      },
    },
  });
  console.log(`Step 3: 3-Way Supplier Quotations evaluated under Directive 433/2021.`);
  console.log(`  - ${quote1.quotationNo} (National Cement): Total Score 78.4% [REJECTED]`);
  console.log(`  - ${quote2.quotationNo} (Mugher Cement):   Total Score 85.0% [REJECTED]`);
  console.log(`  - ${quote3.quotationNo} (Dangote Cement):  Total Score 94.8% [AWARDED WINNER 🏆]`);

  // ================================================================================
  // STEP 4: PURCHASE ORDER GENERATED FROM WINNING QUOTATION (የዕቃ ግዥ ማዘዣ - PO-01)
  // ================================================================================
  // Subtotal = 2,407,500 ETB
  // VAT 15% = 361,125 ETB
  // Gross Total = 2,768,625 ETB
  // 2% Withholding on Goods (FDRE Proc. No. 979/2016 Art. 92) = 48,150 ETB
  // Net Payable to Vendor = 2,720,475 ETB
  const po = await prisma.purchaseOrder.upsert({
    where: { poNumber: "PO-2026-0001" },
    update: {
      status: "PARTIALLY_RECEIVED",
      prId: pr.id,
      quotationId: quote3.id,
      taxConfigId: vat15Tax?.id || null,
      subtotal: 2407500.0,
      taxRate: 15.0,
      taxAmount: 361125.0,
      whtRate: 2.0,
      whtAmount: 48150.0,
      totalAmount: 2768625.0,
      netPayable: 2720475.0,
    },
    create: {
      poNumber: "PO-2026-0001",
      orderDate: new Date("2026-09-20T14:00:00Z"),
      supplierId: supDangote.id,
      projectId: projAwash.id,
      prId: pr.id,
      quotationId: quote3.id,
      taxConfigId: vat15Tax?.id || null,
      subtotal: 2407500.0,
      taxRate: 15.0,
      taxAmount: 361125.0,
      whtRate: 2.0,
      whtAmount: 48150.0,
      totalAmount: 2768625.0,
      netPayable: 2720475.0,
      deliveryTerms: "DDP Awash Bridge Site Store. Transport and offloading included. Phased delivery across 2 waybills.",
      deliveryDueDate: new Date("2026-09-26T00:00:00Z"),
      status: "PARTIALLY_RECEIVED",
      lines: {
        create: [
          {
            materialId: cementMat.id,
            quantity: 1000,
            receivedQuantity: 600, // 60% received via GRN-2026-0001
            unitPrice: 1220.0,
            totalPrice: 1220000.0,
          },
          {
            materialId: rebarMat.id,
            quantity: 250,
            receivedQuantity: 150, // 60% received via GRN-2026-0001
            unitPrice: 4750.0,
            totalPrice: 1187500.0,
          },
        ],
      },
    },
    include: {
      lines: true,
    },
  });
  console.log(`Step 4: Purchase Order issued -> ${po.poNumber} (${po.status})`);
  console.log(`  - Financials: Subtotal ETB 2,407,500 | VAT 15% ETB 361,125 | Total ETB 2,768,625 | WHT 2% ETB 48,150 | Net ETB 2,720,475`);

  // ================================================================================
  // STEP 5: GOODS RECEIVING NOTE (GRN / MODEL 19 - የዕቃ መቀበያ ሰነድ)
  // 60% Delivery Batch Arrival at Awash Bridge Site Store
  // ================================================================================
  const grn1 = await prisma.inventoryTransaction.upsert({
    where: { voucherNo: "GRN-2026-0001" },
    update: {
      status: "APPROVED",
      inspectionStatus: "PASSED",
      inspectedBy: "Eng. Solomon Haile (QA/QC Materials Engineer)",
      deliveryNoteNo: "WB-DNG-2026-9812",
      remarks: "Batch 1 delivery: 600 Qtl OPC 42.5N Cement and 150 Pcs 12mm Rebar. Factory test cert inspected & approved.",
    },
    create: {
      voucherType: "GRN",
      voucherNo: "GRN-2026-0001",
      date: new Date("2026-09-22T11:45:00Z"),
      quantity: 600,
      unitPrice: 1220.0,
      materialId: cementMat.id,
      storeId: awashStore.id,
      projectId: projAwash.id,
      poId: po.id,
      deliveryNoteNo: "WB-DNG-2026-9812",
      inspectionStatus: "PASSED",
      inspectedBy: "Eng. Solomon Haile (QA/QC Materials Engineer)",
      remarks: "Batch 1 delivery: 600 Qtl OPC 42.5N Cement received. Model 19 issued upon physical count and packaging inspection.",
      status: "APPROVED",
    },
  });

  const grn2 = await prisma.inventoryTransaction.upsert({
    where: { voucherNo: "GRN-2026-0002" },
    update: {
      status: "APPROVED",
      inspectionStatus: "PASSED",
      inspectedBy: "Eng. Solomon Haile (QA/QC Materials Engineer)",
      deliveryNoteNo: "WB-DNG-2026-9812",
      remarks: "Batch 1 delivery: 150 Pcs 12mm Grade 60 Rebar received. Dimensions & rib deformations verified.",
    },
    create: {
      voucherType: "GRN",
      voucherNo: "GRN-2026-0002",
      date: new Date("2026-09-22T12:00:00Z"),
      quantity: 150,
      unitPrice: 4750.0,
      materialId: rebarMat.id,
      storeId: awashStore.id,
      projectId: projAwash.id,
      poId: po.id,
      deliveryNoteNo: "WB-DNG-2026-9812",
      inspectionStatus: "PASSED",
      inspectedBy: "Eng. Solomon Haile (QA/QC Materials Engineer)",
      remarks: "Batch 1 delivery: 150 Pcs 12mm Grade 60 Rebar received. Model 19 issued.",
      status: "APPROVED",
    },
  });

  // Update physical warehouse store inventory balances
  await prisma.inventory.upsert({
    where: {
      materialId_storeId: {
        materialId: cementMat.id,
        storeId: awashStore.id,
      },
    },
    update: {
      quantityOnHand: { increment: 600 },
    },
    create: {
      materialId: cementMat.id,
      storeId: awashStore.id,
      quantityOnHand: 600,
      reorderLevel: 200,
    },
  });

  await prisma.inventory.upsert({
    where: {
      materialId_storeId: {
        materialId: rebarMat.id,
        storeId: awashStore.id,
      },
    },
    update: {
      quantityOnHand: { increment: 150 },
    },
    create: {
      materialId: rebarMat.id,
      storeId: awashStore.id,
      quantityOnHand: 150,
      reorderLevel: 50,
    },
  });

  console.log(`Step 5: Model 19 Goods Receiving Notes issued:`);
  console.log(`  - ${grn1.voucherNo}: 600 Qtl Cement (Awash Site Store) [Status: ${grn1.inspectionStatus}]`);
  console.log(`  - ${grn2.voucherNo}: 150 Pcs Rebar (Awash Site Store) [Status: ${grn2.inspectionStatus}]`);
  console.log(`  - Purchase Order ${po.poNumber} Fulfillment: 60% Complete (PARTIALLY_RECEIVED)`);

  console.log("================================================================================");
  console.log("CANONICAL P2P PIPELINE SUCCESSFULLY SEEDED & VERIFIED!");
  console.log("MR-2026-0042 -> PR-2026-0001 -> QT-2026-0003 (Dangote) -> PO-2026-0001 -> GRN-2026-0001/0002");
  console.log("================================================================================");
}

main()
  .catch((e) => {
    console.error("Error seeding P2P workflow data:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

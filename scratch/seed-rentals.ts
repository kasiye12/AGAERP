import { prisma } from "../src/lib/prisma";
import { formatEthiopianDate } from "../src/lib/ethiopianCalendar";

async function main() {
  console.log("Seeding canonical Equipment Rental Agreements and Machines...");

  // 1. Get or create sample project
  let project = await prisma.project.findFirst({
    where: { code: "PRJ-AWASH-01" },
  });

  if (!project) {
    project = await prisma.project.create({
      data: {
        code: "PRJ-AWASH-01",
        name: "Awash River Dual Carriage Bridge & Access Arterial",
        location: "Afar / Oromia Regional Boundary, Awash 40",
        budget: 450000000,
        status: "ACTIVE",
        startDate: new Date("2025-09-01"),
        endDate: new Date("2027-12-31"),
      },
    });
  }

  const now = new Date();
  const ethDateStr = formatEthiopianDate(now, "short");

  // 2. Ensure EQ-EXC-RENT-001 (HIRED_IN from Afro-Tsion) exists in Equipment Master
  let hiredInEq = await prisma.equipment.findUnique({
    where: { equipmentCode: "EQ-EXC-RENT-001" },
  });

  if (!hiredInEq) {
    hiredInEq = await prisma.equipment.create({
      data: {
        equipmentCode: "EQ-EXC-RENT-001",
        name: "Caterpillar 336D Hydraulic Heavy Excavator",
        category: "Heavy Earthmoving",
        plateNumber: "3-ET-A48291",
        status: "DEPLOYED",
      },
    });
    console.log("Created Equipment Asset:", hiredInEq.equipmentCode);

    await prisma.equipmentDeployment.create({
      data: {
        equipmentId: hiredInEq.id,
        projectId: project.id,
        deployDate: new Date("2026-03-01"),
        status: "ACTIVE",
        rentalRate: 2800.0,
        meterReading: 1365.0,
      },
    });
  }

  // 3. Ensure ERA-2026-0001 (HIRED_IN) is linked to hiredInEq
  let agreement1 = await prisma.equipmentRentalAgreement.findUnique({
    where: { agreementNo: "ERA-2026-0001" },
  });

  if (!agreement1) {
    agreement1 = await prisma.equipmentRentalAgreement.create({
      data: {
        agreementNo: "ERA-2026-0001",
        agreementDate: now,
        agreementDateEth: ethDateStr,
        agreementType: "HIRED_IN",
        vendorOrCustomerName: "Afro-Tsion Plant Hire & Earthmoving Plc",
        vendorOrCustomerTin: "0048291045",
        licenseNumber: "AA/B/14/029/98",
        contactPhone: "+251 91 142 8899",
        contactPerson: "Ato Alemayehu Gizaw",
        bankName: "Commercial Bank of Ethiopia",
        bankAccount: "1000188923451",
        location: "Awash River Bridge Site, Km 42",
        projectId: project.id,
        equipmentId: hiredInEq.id,
        equipmentName: "Caterpillar 336D Hydraulic Heavy Excavator",
        equipmentCode: "EQ-EXC-RENT-001",
        plateNumber: "3-ET-A48291",
        chassisNo: "CAT0336DJPR01982",
        category: "Heavy Earthmoving",
        fuelMode: "DRY_LEASE",
        operatorIncluded: true,
        operatorName: "Bekele Megersa (Licensed Heavy Operator)",
        agreedHourlyRate: 2800.0,
        agreedDailyRate: 22400.0,
        minMonthlyHours: 150.0,
        overtimeMultiplier: 1.25,
        advancePaymentAmount: 250000.0,
        advanceRecoveryRatePercent: 20.0,
        advanceRecoveredAmount: 61600.0,
        mobilizationFee: 45000.0,
        demobilizationFee: 45000.0,
        vatRate: 15.0,
        whtRate: 2.0,
        status: "ACTIVE",
        startDate: new Date("2026-03-01"),
        endDate: new Date("2026-12-31"),
        termsAndConditions:
          "Standard Ethiopian Commercial Heavy Machinery Rental Agreement. Dry lease fuel supplied by TNT Awash Site depot. Regular greasing and operator salary covered by Lessor. Advance payment of 250,000 ETB amortized at 20% of gross certified earnings on each Model EPC-01 certificate until fully liquidated.",
        preparedBy: "Plant & Equipment Commercial Directorate",
        approvedBy: "Solomon Tadesse (General Manager)",
      },
    });
    console.log("Created Agreement:", agreement1.agreementNo);
  } else if (!agreement1.equipmentId) {
    await prisma.equipmentRentalAgreement.update({
      where: { id: agreement1.id },
      data: { equipmentId: hiredInEq.id },
    });
    console.log("Linked ERA-2026-0001 to Equipment ID:", hiredInEq.id);
  }

  // 4. Ensure Payment Certificate EPC-2026-0001 exists
  const existingCert = await prisma.equipmentPaymentCertificate.findUnique({
    where: { certificateNo: "EPC-2026-0001" },
  });

  if (!existingCert) {
    const voucher = await prisma.paymentVoucher.create({
      data: {
        voucherNo: "PV-2026-0002",
        voucherDate: now,
        voucherDateEth: ethDateStr,
        payeeType: "SUPPLIER",
        payeeName: "Afro-Tsion Plant Hire & Earthmoving Plc",
        payeeTin: "0048291045",
        bankName: "Commercial Bank of Ethiopia",
        bankAccountNo: "1000188923451",
        paymentMethod: "BANK_TRANSFER",
        projectId: project.id,
        invoiceRef: "EPC-2026-0001",
        poNumber: "ERA-2026-0001",
        description:
          "Equipment Payment Certificate EPC-2026-0001 for CAT 336D Excavator (3-ET-A48291) - Advance Amortized: ETB 61,600.00",
        category: "EQUIPMENT_RENTAL",
        grossAmount: 308000.0,
        vatRate: 15.0,
        vatAmount: 30660.0,
        totalInvoiceAmount: 338660.0,
        whtRate: 2.0,
        whtAmount: 4088.0,
        advanceRecovery: 61600.0,
        otherDeductions: 42000.0,
        netPayable: 230972.0,
        currency: "ETB",
        status: "APPROVED",
        preparedBy: "Ato Yonas Bekele (Plant Timekeeper)",
        auditedBy: "Eng. Dawit Haile (Resident Engineer)",
        approvedBy: "Ato Solomon Tadesse (Project Director)",
        remarks:
          "Advance recovery: ETB 61,600 deducted (Remaining advance pool: ETB 188,400.00). Fuel supplied: 350 L (ETB 42,000.00).",
      },
    });

    const cert = await prisma.equipmentPaymentCertificate.create({
      data: {
        certificateNo: "EPC-2026-0001",
        certificateDate: now,
        certificateDateEth: ethDateStr,
        agreementId: agreement1.id,
        periodStart: new Date("2026-03-01"),
        periodEnd: new Date("2026-03-15"),
        openingSmu: 1250.0,
        closingSmu: 1365.0,
        totalHours: 115.0,
        workingHours: 110.0,
        idleHours: 3.0,
        breakdownHours: 2.0,
        agreedHourlyRate: 2800.0,
        grossAmount: 308000.0,
        advanceBalanceBefore: 250000.0,
        advanceRecoveryRatePercent: 20.0,
        advanceRecoveryAmount: 61600.0,
        advanceBalanceAfter: 188400.0,
        fuelDeductions: 42000.0,
        fuelLitersSupplied: 350.0,
        otherDeductions: 0.0,
        deductionRemarks: "350 Liters of Diesel supplied from Awash Site Depot (Coupon #38491)",
        netBeforeTax: 204400.0,
        vatRate: 15.0,
        vatAmount: 30660.0,
        whtRate: 2.0,
        whtAmount: 4088.0,
        netPayable: 230972.0,
        status: "APPROVED",
        timekeeperName: "Ato Yonas Bekele (Plant Timekeeper)",
        residentEngineerName: "Eng. Dawit Haile (Resident Engineer)",
        approvedByName: "Ato Solomon Tadesse (Project Director)",
        remarks: "Certified per daily equipment shift logs and GPS telematics audit.",
        paymentVoucherId: voucher.id,
      },
    });
    console.log("Created Payment Certificate:", cert.certificateNo);
  }

  // 5. Ensure ERA-2026-0002 (HIRED_OUT: Commercial Rental to Client Alsam Earthworks) exists for EQ-EXC-001
  const ownedExcavator = await prisma.equipment.findUnique({
    where: { equipmentCode: "EQ-EXC-001" },
  });

  if (ownedExcavator) {
    let agreement2 = await prisma.equipmentRentalAgreement.findUnique({
      where: { agreementNo: "ERA-2026-0002" },
    });

    if (!agreement2) {
      agreement2 = await prisma.equipmentRentalAgreement.create({
        data: {
          agreementNo: "ERA-2026-0002",
          agreementDate: now,
          agreementDateEth: ethDateStr,
          agreementType: "HIRED_OUT",
          vendorOrCustomerName: "Alsam Earthworks & Paving PLC",
          vendorOrCustomerTin: "0039182741",
          licenseNumber: "AA/B/12/991/14",
          contactPhone: "+251 92 334 1122",
          contactPerson: "Ato Mulugeta Assefa",
          bankName: "Dashen Bank SC",
          bankAccount: "5109823412011",
          location: "Modjo-Batu Expressway Package 2",
          projectId: project.id,
          equipmentId: ownedExcavator.id,
          equipmentName: ownedExcavator.name,
          equipmentCode: ownedExcavator.equipmentCode,
          plateNumber: ownedExcavator.plateNumber,
          category: "Heavy Earthmoving",
          fuelMode: "DRY_LEASE",
          operatorIncluded: true,
          operatorName: "Teshale Desta (TNT Senior Operator)",
          agreedHourlyRate: 2400.0,
          agreedDailyRate: 19200.0,
          minMonthlyHours: 160.0,
          overtimeMultiplier: 1.25,
          advancePaymentAmount: 180000.0,
          advanceRecoveryRatePercent: 20.0,
          advanceRecoveredAmount: 36000.0,
          mobilizationFee: 35000.0,
          demobilizationFee: 35000.0,
          vatRate: 15.0,
          whtRate: 2.0,
          status: "ACTIVE",
          startDate: new Date("2026-02-15"),
          endDate: new Date("2026-11-30"),
          termsAndConditions:
            "TNT Machinery Commercial Out-Rental Agreement. Hirer provides dry lease fuel; TNT provides certified operator and preventative maintenance.",
          preparedBy: "Plant & Equipment Commercial Directorate",
          approvedBy: "Solomon Tadesse (General Manager)",
        },
      });
      console.log("Created HIRED_OUT Agreement:", agreement2.agreementNo);
    }
  }

  console.log("Seeding verified successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

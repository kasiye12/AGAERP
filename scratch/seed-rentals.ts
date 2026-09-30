import { prisma } from "../src/lib/prisma";
import { formatEthiopianDate } from "../src/lib/ethiopianCalendar";

async function main() {
  console.log("Seeding canonical Equipment Rental Agreement and Payment Certificate...");

  // 1. Get or create a sample project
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

  // 2. Check if agreement already exists
  let agreement = await prisma.equipmentRentalAgreement.findUnique({
    where: { agreementNo: "ERA-2026-0001" },
  });

  const now = new Date();
  const ethDateStr = formatEthiopianDate(now, "short");

  if (!agreement) {
    agreement = await prisma.equipmentRentalAgreement.create({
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
        equipmentName: "Caterpillar 336D Hydraulic Heavy Excavator",
        equipmentCode: "EQ-EXC-RENT-001",
        plateNumber: "3-ET-A48291",
        chassisNo: "CAT0336DJPR01982",
        category: "Excavator",
        fuelMode: "DRY_LEASE",
        operatorIncluded: true,
        operatorName: "Bekele Megersa (Licensed Heavy Operator)",
        agreedHourlyRate: 2800.0, // LOCKED CONTRACT RATE
        agreedDailyRate: 22400.0,
        minMonthlyHours: 150.0,
        overtimeMultiplier: 1.25,
        advancePaymentAmount: 250000.0, // Total advance paid
        advanceRecoveryRatePercent: 20.0, // 20% recovered per certificate
        advanceRecoveredAmount: 61600.0, // 1st certificate amortized 61,600 ETB
        mobilizationFee: 45000.0,
        demobilizationFee: 45000.0,
        vatRate: 15.0,
        whtRate: 2.0, // MoREV Proclamation No. 979/2016 Art. 92
        status: "ACTIVE",
        startDate: new Date("2026-03-01"),
        endDate: new Date("2026-12-31"),
        termsAndConditions:
          "Standard Ethiopian Commercial Heavy Machinery Rental Agreement. Dry lease fuel supplied by TNT Awash Site depot. Regular greasing and operator salary covered by Lessor. Advance payment of 250,000 ETB amortized at 20% of gross certified earnings on each Model EPC-01 certificate until fully liquidated.",
        preparedBy: "Plant & Equipment Commercial Directorate",
        approvedBy: "Solomon Tadesse (General Manager)",
      },
    });
    console.log("Created Equipment Rental Agreement:", agreement.agreementNo);
  }

  // 3. Check if payment certificate exists
  const existingCert = await prisma.equipmentPaymentCertificate.findUnique({
    where: { certificateNo: "EPC-2026-0001" },
  });

  if (!existingCert) {
    // Also create linked Payment Voucher in Accounts Payable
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
        grossAmount: 308000.0, // 110 hrs * 2,800
        vatRate: 15.0,
        vatAmount: 30660.0,
        totalInvoiceAmount: 338660.0,
        whtRate: 2.0, // 2% under Proclamation No. 979/2016 Art. 92
        whtAmount: 4088.0,
        advanceRecovery: 61600.0,
        otherDeductions: 42000.0, // Fuel deduction (350 L * 120 ETB)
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
        agreementId: agreement.id,
        periodStart: new Date("2026-03-01"),
        periodEnd: new Date("2026-03-15"),
        openingSmu: 1250.0,
        closingSmu: 1365.0,
        totalHours: 115.0,
        workingHours: 110.0,
        idleHours: 3.0,
        breakdownHours: 2.0,
        agreedHourlyRate: 2800.0, // LOCKED CONTRACT RATE
        grossAmount: 308000.0,
        advanceBalanceBefore: 250000.0,
        advanceRecoveryRatePercent: 20.0,
        advanceRecoveryAmount: 61600.0,
        advanceBalanceAfter: 188400.0,
        fuelDeductions: 42000.0,
        fuelLitersSupplied: 350.0,
        otherDeductions: 0.0,
        deductionRemarks: "350 Liters of Diesel supplied from Awash Site Depot (Coupon #38491)",
        netBeforeTax: 204400.0, // 308000 - 61600 - 42000
        vatRate: 15.0,
        vatAmount: 30660.0,
        whtRate: 2.0,
        whtAmount: 4088.0,
        netPayable: 230972.0, // 204400 + 30660 - 4088
        status: "APPROVED",
        timekeeperName: "Ato Yonas Bekele (Plant Timekeeper)",
        residentEngineerName: "Eng. Dawit Haile (Resident Engineer)",
        approvedByName: "Ato Solomon Tadesse (Project Director)",
        remarks: "Certified per daily equipment shift logs and GPS telematics audit.",
        paymentVoucherId: voucher.id,
      },
    });
    console.log("Created Equipment Payment Certificate:", cert.certificateNo);
  }

  console.log("Seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

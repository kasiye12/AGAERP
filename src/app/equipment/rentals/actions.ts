"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireModulePermission } from "@/lib/permissions";
import { requireProjectTaskAccess } from "@/lib/projectAccess";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import {
  validateInput,
  CreateRentalAgreementSchema,
  UpdateRentalAgreementSchema,
  IssuePaymentCertificateSchema,
} from "@/lib/validation";

export interface CreateRentalAgreementInput {
  agreementType?: "HIRED_IN" | "HIRED_OUT";
  vendorOrCustomerName: string;
  vendorOrCustomerTin?: string;
  licenseNumber?: string;
  contactPhone?: string;
  contactPerson?: string;
  bankName?: string;
  bankAccount?: string;
  location?: string;
  projectId?: string;
  equipmentId?: string;
  equipmentName: string;
  equipmentCode?: string;
  plateNumber?: string;
  chassisNo?: string;
  category?: string;
  fuelMode?: "DRY_LEASE" | "WET_LEASE";
  operatorIncluded?: boolean;
  operatorName?: string;
  agreedHourlyRate: number;
  agreedDailyRate?: number;
  minMonthlyHours?: number;
  overtimeMultiplier?: number;
  advancePaymentAmount?: number;
  advanceRecoveryRatePercent?: number;
  mobilizationFee?: number;
  demobilizationFee?: number;
  startDate: string;
  endDate?: string;
  termsAndConditions?: string;
  preparedBy: string;
}

export interface IssuePaymentCertificateInput {
  agreementId: string;
  periodStart: string;
  periodEnd: string;
  openingSmu: number;
  closingSmu: number;
  workingHours: number;
  idleHours?: number;
  breakdownHours?: number;
  fuelDeductions?: number;
  fuelLitersSupplied?: number;
  otherDeductions?: number;
  deductionRemarks?: string;
  timekeeperName?: string;
  residentEngineerName?: string;
  approvedByName?: string;
  remarks?: string;
}

/**
 * Generate sequential Agreement Number: ERA-YYYY-XXXX
 */
async function generateAgreementNo(): Promise<string> {
  const currentYear = new Date().getFullYear();
  const prefix = `ERA-${currentYear}-`;

  const lastAgreement = await prisma.equipmentRentalAgreement.findFirst({
    where: { agreementNo: { startsWith: prefix } },
    orderBy: { agreementNo: "desc" },
    select: { agreementNo: true },
  });

  let nextSequence = 1;
  if (lastAgreement?.agreementNo) {
    const parts = lastAgreement.agreementNo.split("-");
    const lastNum = parseInt(parts[2], 10);
    if (!isNaN(lastNum)) {
      nextSequence = lastNum + 1;
    }
  }

  return `${prefix}${String(nextSequence).padStart(4, "0")}`;
}

/**
 * Generate sequential Payment Certificate Number: EPC-YYYY-XXXX
 */
async function generateCertificateNo(): Promise<string> {
  const currentYear = new Date().getFullYear();
  const prefix = `EPC-${currentYear}-`;

  const lastCert = await prisma.equipmentPaymentCertificate.findFirst({
    where: { certificateNo: { startsWith: prefix } },
    orderBy: { certificateNo: "desc" },
    select: { certificateNo: true },
  });

  let nextSequence = 1;
  if (lastCert?.certificateNo) {
    const parts = lastCert.certificateNo.split("-");
    const lastNum = parseInt(parts[2], 10);
    if (!isNaN(lastNum)) {
      nextSequence = lastNum + 1;
    }
  }

  return `${prefix}${String(nextSequence).padStart(4, "0")}`;
}

/**
 * Generate sequential Payment Voucher Number: PV-YYYY-XXXX
 */
async function generatePaymentVoucherNo(): Promise<string> {
  const currentYear = new Date().getFullYear();
  const prefix = `PV-${currentYear}-`;

  const lastVoucher = await prisma.paymentVoucher.findFirst({
    where: { voucherNo: { startsWith: prefix } },
    orderBy: { voucherNo: "desc" },
    select: { voucherNo: true },
  });

  let nextSequence = 1;
  if (lastVoucher?.voucherNo) {
    const parts = lastVoucher.voucherNo.split("-");
    const lastNum = parseInt(parts[2], 10);
    if (!isNaN(lastNum)) {
      nextSequence = lastNum + 1;
    }
  }

  return `${prefix}${String(nextSequence).padStart(4, "0")}`;
}

/**
 * Create a new Equipment Rental Agreement (Model ERA-01)
 * Enforces contract hourly rate and advance payment recovery parameters.
 */
export async function createRentalAgreement(
  input: CreateRentalAgreementInput
): Promise<{ success: boolean; agreement?: any; error?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "CREATE", "EQP_MANAGE_LEASES");
    if (!perm.allowed) {
      return { success: false, error: perm.message };
    }

    const validation = validateInput(CreateRentalAgreementSchema, input);
    if (!validation.success) {
      return { success: false, error: validation.error };
    }
    const validated = validation.data;

    if (validated.projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId || "", validated.projectId, "EQUIPMENT_REQUESTS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message };
      }
    }

    const agreementNo = await generateAgreementNo();
    const now = new Date();
    const ethDateStr = formatEthiopianDate(now, "short");

    let equipmentId = validated.equipmentId || null;
    let equipmentCode = validated.equipmentCode?.trim() || null;

    // Automatically resolve or register the machinery in Equipment Master so all rented machines are managed by agreement role
    if (!equipmentId) {
      if (equipmentCode) {
        const existingEq = await prisma.equipment.findUnique({
          where: { equipmentCode },
        });
        if (existingEq) {
          equipmentId = existingEq.id;
        }
      }

      if (!equipmentId) {
        if (!equipmentCode) {
          const count = await prisma.equipment.count({
            where: { equipmentCode: { startsWith: "EQ-RENT-" } },
          });
          equipmentCode = `EQ-RENT-${String(count + 1).padStart(3, "0")}`;
        }

        const newEq = await prisma.equipment.create({
          data: {
            equipmentCode,
            name: input.equipmentName.trim(),
            category: input.category || "Heavy Machinery",
            plateNumber: input.plateNumber?.trim() || null,
            status: input.projectId ? "DEPLOYED" : "AVAILABLE",
          },
        });
        equipmentId = newEq.id;

        if (input.projectId) {
          await prisma.equipmentDeployment.create({
            data: {
              equipmentId: newEq.id,
              projectId: input.projectId,
              deployDate: new Date(input.startDate),
              status: "ACTIVE",
              rentalRate: input.agreedHourlyRate,
            },
          });
        }
      }
    }

    const agreement = await prisma.equipmentRentalAgreement.create({
      data: {
        agreementNo,
        agreementDate: now,
        agreementDateEth: ethDateStr,
        agreementType: input.agreementType || "HIRED_IN",
        vendorOrCustomerName: input.vendorOrCustomerName.trim(),
        vendorOrCustomerTin: input.vendorOrCustomerTin?.trim() || null,
        licenseNumber: input.licenseNumber?.trim() || null,
        contactPhone: input.contactPhone?.trim() || null,
        contactPerson: input.contactPerson?.trim() || null,
        bankName: input.bankName?.trim() || null,
        bankAccount: input.bankAccount?.trim() || null,
        location: input.location?.trim() || null,
        projectId: input.projectId || null,
        equipmentId,
        equipmentName: input.equipmentName.trim(),
        equipmentCode,
        plateNumber: input.plateNumber?.trim() || null,
        chassisNo: input.chassisNo?.trim() || null,
        category: input.category || "Heavy Machinery",
        fuelMode: input.fuelMode || "DRY_LEASE",
        operatorIncluded: input.operatorIncluded ?? true,
        operatorName: input.operatorName?.trim() || null,
        agreedHourlyRate: input.agreedHourlyRate,
        agreedDailyRate: input.agreedDailyRate ? input.agreedDailyRate : null,
        minMonthlyHours: input.minMonthlyHours || 0,
        overtimeMultiplier: input.overtimeMultiplier || 1.0,
        advancePaymentAmount: input.advancePaymentAmount || 0,
        advanceRecoveryRatePercent: input.advanceRecoveryRatePercent ?? 20.0,
        advanceRecoveredAmount: 0,
        mobilizationFee: input.mobilizationFee || 0,
        demobilizationFee: input.demobilizationFee || 0,
        vatRate: 15.0,
        whtRate: 3.0, // MoREV Proclamation No. 979/2016 Art. 92
        status: "ACTIVE",
        startDate: new Date(input.startDate),
        endDate: input.endDate ? new Date(input.endDate) : null,
        termsAndConditions: input.termsAndConditions?.trim() || null,
        preparedBy: input.preparedBy || "Equipment & Procurement Division",
      },
      include: {
        project: true,
        equipment: true,
      },
    });

    revalidatePath("/equipment");
    revalidatePath("/equipment/rentals");
    revalidatePath("/equipment/deployment");
    return { success: true, agreement };
  } catch (err: any) {
    console.error("Failed to create equipment rental agreement:", err);
    return { success: false, error: err.message || "Failed to create agreement." };
  }
}

/**
 * Issue Equipment Payment Certificate (Model EPC-01 / የማሽነሪ ኪራይ ክፍያ ማረጋገጫ ሰነድ)
 * Strictly linked to Agreement:
 * 1. Rates are locked from the agreement (read-only and server-validated).
 * 2. Advance payment is amortized automatically: min(gross * recoveryRate%, remainingAdvanceBalance).
 * 3. Deducts fuel/other site deductions.
 * 4. Applies statutory 15% VAT and 3% Withholding Tax (MoREV Proclamation No. 979/2016 Art. 92).
 * 5. Atomically increments recovered amount on agreement and posts Payment Voucher in Accounts Payable.
 */
export async function issueEquipmentPaymentCertificate(
  input: IssuePaymentCertificateInput
): Promise<{ success: boolean; certificate?: any; error?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "APPROVE", "EQP_CERTIFY_PAYMENT");
    if (!perm.allowed) {
      return { success: false, error: perm.message };
    }

    const validation = validateInput(IssuePaymentCertificateSchema, input);
    if (!validation.success) {
      return { success: false, error: validation.error };
    }
    const validated = validation.data;

    // 1. Fetch Agreement with current recovery balances
    const agreement = await prisma.equipmentRentalAgreement.findUnique({
      where: { id: validated.agreementId },
      include: {
        project: true,
        equipment: true,
      },
    });

    if (!agreement) {
      return { success: false, error: "Selected Equipment Rental Agreement not found." };
    }
    if (agreement.status === "TERMINATED" || agreement.status === "COMPLETED") {
      return { success: false, error: `Agreement is currently ${agreement.status}. Cannot issue certificates.` };
    }

    if (agreement.projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId || "", agreement.projectId, "EQUIPMENT_REQUESTS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message };
      }
    }

    // 2. LOCKED CONTRACT HOURLY RATE FROM AGREEMENT (Tamper-Proof)
    const lockedHourlyRate = Number(agreement.agreedHourlyRate);

    // 3. Working Hours & Gross Amount
    const totalHours = Math.max(0, input.closingSmu - input.openingSmu);
    const workingHours = Number(input.workingHours);
    const idleHours = Number(input.idleHours || 0);
    const breakdownHours = Number(input.breakdownHours || 0);
    const grossAmount = Math.round(workingHours * lockedHourlyRate * 100) / 100;

    // 4. Advance Payment Amortization Calculation
    const totalAdvance = Number(agreement.advancePaymentAmount);
    const cumulativeRecovered = Number(agreement.advanceRecoveredAmount);
    const advanceBalanceBefore = Math.max(0, totalAdvance - cumulativeRecovered);

    const recoveryRatePercent = Number(agreement.advanceRecoveryRatePercent) || 20.0;
    const theoreticalRecovery = Math.round(grossAmount * (recoveryRatePercent / 100) * 100) / 100;
    // Advance recovery cannot exceed remaining advance balance
    const advanceRecoveryAmount = Math.min(theoreticalRecovery, advanceBalanceBefore);
    const advanceBalanceAfter = Math.max(0, advanceBalanceBefore - advanceRecoveryAmount);

    // 5. Fuel & Other Deductions
    const fuelDeductions = Math.max(0, Number(input.fuelDeductions || 0));
    const fuelLitersSupplied = Number(input.fuelLitersSupplied || 0);
    const otherDeductions = Math.max(0, Number(input.otherDeductions || 0));

    // 6. Net Before Tax
    const netBeforeTax = Math.max(
      0,
      Math.round((grossAmount - advanceRecoveryAmount - fuelDeductions - otherDeductions) * 100) / 100
    );

    // 7. Statutory Taxes (15% VAT and 3% WHT under Proclamation No. 979/2016 Art. 92)
    const vatRate = Number(agreement.vatRate) || 15.0;
    const vatAmount = Math.round(netBeforeTax * (vatRate / 100) * 100) / 100;

    const whtRate = Number(agreement.whtRate) || 3.0;
    const whtAmount = Math.round(netBeforeTax * (whtRate / 100) * 100) / 100;

    // 8. Net Disbursable Amount
    const netPayable = Math.round((netBeforeTax + vatAmount - whtAmount) * 100) / 100;

    const certNo = await generateCertificateNo();
    const now = new Date();
    const certDateEth = formatEthiopianDate(now, "short");
    const voucherNo = await generatePaymentVoucherNo();

    // 9. Atomic Transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create Payment Voucher for Accounts Payable
      let paymentVoucher = null;
      if (agreement.agreementType === "HIRED_IN") {
        paymentVoucher = await tx.paymentVoucher.create({
          data: {
            voucherNo,
            voucherDate: now,
            voucherDateEth: certDateEth,
            payeeType: "SUPPLIER",
            payeeName: agreement.vendorOrCustomerName,
            payeeTin: agreement.vendorOrCustomerTin || null,
            bankName: agreement.bankName || "Commercial Bank of Ethiopia",
            bankAccountNo: agreement.bankAccount || null,
            paymentMethod: "BANK_TRANSFER",
            projectId: agreement.projectId || null,
            invoiceRef: certNo,
            poNumber: agreement.agreementNo,
            description: `Equipment Rental Payment Certificate ${certNo} for ${agreement.equipmentName} (${agreement.plateNumber || agreement.equipmentCode || "Machinery"}) - Advance Amortized: ETB ${advanceRecoveryAmount.toLocaleString()}`,
            category: "EQUIPMENT_RENTAL",
            grossAmount,
            vatRate,
            vatAmount,
            totalInvoiceAmount: grossAmount + vatAmount,
            whtRate,
            whtAmount,
            advanceRecovery: advanceRecoveryAmount,
            otherDeductions: fuelDeductions + otherDeductions,
            netPayable,
            currency: "ETB",
            status: "APPROVED",
            preparedBy: input.timekeeperName || "Plant & Equipment Timekeeper",
            auditedBy: input.residentEngineerName || "Resident Engineer",
            approvedBy: input.approvedByName || "Project Manager / Director",
            remarks: `Issued under Agreement ${agreement.agreementNo}. Remaining advance: ETB ${advanceBalanceAfter.toLocaleString()}`,
          },
        });
      }

      // Create Equipment Payment Certificate
      const certificate = await tx.equipmentPaymentCertificate.create({
        data: {
          certificateNo: certNo,
          certificateDate: now,
          certificateDateEth: certDateEth,
          agreementId: agreement.id,
          periodStart: new Date(input.periodStart),
          periodEnd: new Date(input.periodEnd),
          openingSmu: input.openingSmu,
          closingSmu: input.closingSmu,
          totalHours,
          workingHours,
          idleHours,
          breakdownHours,
          agreedHourlyRate: lockedHourlyRate,
          grossAmount,
          advanceBalanceBefore,
          advanceRecoveryRatePercent: recoveryRatePercent,
          advanceRecoveryAmount,
          advanceBalanceAfter,
          fuelDeductions,
          fuelLitersSupplied,
          otherDeductions,
          deductionRemarks: input.deductionRemarks?.trim() || null,
          netBeforeTax,
          vatRate,
          vatAmount,
          whtRate,
          whtAmount,
          netPayable,
          status: "APPROVED",
          timekeeperName: input.timekeeperName?.trim() || null,
          residentEngineerName: input.residentEngineerName?.trim() || null,
          approvedByName: input.approvedByName?.trim() || null,
          remarks: input.remarks?.trim() || null,
          paymentVoucherId: paymentVoucher ? paymentVoucher.id : null,
        },
        include: {
          agreement: {
            include: {
              project: true,
              equipment: true,
            },
          },
          paymentVoucher: true,
        },
      });

      // Update Agreement Cumulative Recovered Amount
      const newTotalRecovered = cumulativeRecovered + advanceRecoveryAmount;
      await tx.equipmentRentalAgreement.update({
        where: { id: agreement.id },
        data: {
          advanceRecoveredAmount: newTotalRecovered,
        },
      });

      return certificate;
    });

    revalidatePath("/equipment/rentals");
    revalidatePath("/equipment/deployment");
    revalidatePath("/finance/payables");
    return { success: true, certificate: result };
  } catch (err: any) {
    console.error("Failed to issue equipment payment certificate:", err);
    return { success: false, error: err.message || "Failed to issue certificate." };
  }
}

/**
 * Fetch all rental agreements with their certificates
 */
export async function getRentalAgreements() {
  return prisma.equipmentRentalAgreement.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      project: {
        select: { id: true, code: true, name: true, location: true },
      },
      equipment: {
        select: { id: true, equipmentCode: true, name: true, plateNumber: true, category: true },
      },
      paymentCertificates: {
        orderBy: { certificateDate: "desc" },
      },
    },
  });
}

/**
 * Fetch all payment certificates
 */
export async function getPaymentCertificates() {
  return prisma.equipmentPaymentCertificate.findMany({
    orderBy: { certificateDate: "desc" },
    include: {
      agreement: {
        include: {
          project: {
            select: { id: true, code: true, name: true, location: true },
          },
          equipment: {
            select: { id: true, equipmentCode: true, name: true, plateNumber: true, category: true },
          },
        },
      },
      paymentVoucher: true,
    },
  });
}

/**
 * Automatically query and aggregate verified EquipmentShiftLog records for the agreement's machinery
 * within the specified billing period (periodStart to periodEnd).
 * Returns opening SMU, closing SMU, total working hours, idle hours, breakdown hours,
 * fuel liters supplied, fuel deduction cost (e.g. at 120 ETB/L), and fuel coupon reference strings.
 */
export async function getShiftLogsForAgreementPeriod(
  agreementId: string,
  periodStart: string,
  periodEnd: string,
  fuelUnitPrice: number = 120.0
): Promise<{
  success: boolean;
  data?: {
    logCount: number;
    openingSmu: number;
    closingSmu: number;
    totalHours: number;
    workingHours: number;
    idleHours: number;
    breakdownHours: number;
    fuelLiters: number;
    fuelDeductionCost: number;
    fuelCouponNos: string;
    logDates: string[];
    operators: string[];
  };
  error?: string;
}> {
  try {
    const agreement = await prisma.equipmentRentalAgreement.findUnique({
      where: { id: agreementId },
      include: { equipment: true, project: true },
    });

    if (!agreement) {
      return { success: false, error: "Agreement not found." };
    }

    const start = new Date(periodStart);
    const end = new Date(periodEnd);
    end.setHours(23, 59, 59, 999);

    // Query shift logs matching equipmentId or plateNumber or equipmentCode
    const filterConditions: any[] = [];
    if (agreement.equipmentId) {
      filterConditions.push({ equipmentId: agreement.equipmentId });
    }
    if (agreement.plateNumber) {
      filterConditions.push({ equipment: { plateNumber: agreement.plateNumber } });
    }
    if (agreement.equipmentCode) {
      filterConditions.push({ equipment: { equipmentCode: agreement.equipmentCode } });
    }

    if (filterConditions.length === 0) {
      return {
        success: true,
        data: {
          logCount: 0,
          openingSmu: 0,
          closingSmu: 0,
          totalHours: 0,
          workingHours: 0,
          idleHours: 0,
          breakdownHours: 0,
          fuelLiters: 0,
          fuelDeductionCost: 0,
          fuelCouponNos: "",
          logDates: [],
          operators: [],
        },
      };
    }

    const logs = await prisma.equipmentShiftLog.findMany({
      where: {
        OR: filterConditions,
        logDate: {
          gte: start,
          lte: end,
        },
      },
      orderBy: { logDate: "asc" },
    });

    if (logs.length === 0) {
      return {
        success: true,
        data: {
          logCount: 0,
          openingSmu: 0,
          closingSmu: 0,
          totalHours: 0,
          workingHours: 0,
          idleHours: 0,
          breakdownHours: 0,
          fuelLiters: 0,
          fuelDeductionCost: 0,
          fuelCouponNos: "",
          logDates: [],
          operators: [],
        },
      };
    }

    const openingSmu = Number(logs[0].openingSmu);
    const closingSmu = Number(logs[logs.length - 1].closingSmu);
    const workingHours = logs.reduce((sum, l) => sum + Number(l.workingHours || 0), 0);
    const idleHours = logs.reduce((sum, l) => sum + Number(l.idleHours || 0), 0);
    const breakdownHours = logs.reduce((sum, l) => sum + Number(l.breakdownHours || 0), 0);
    const totalHours = Math.max(0, closingSmu - openingSmu);

    const fuelLiters = logs.reduce((sum, l) => sum + Number(l.fuelLiters || 0), 0);
    const fuelDeductionCost = Math.round(fuelLiters * fuelUnitPrice * 100) / 100;

    const couponSet = new Set<string>();
    logs.forEach((l) => {
      if (l.fuelCouponNo && l.fuelCouponNo.trim()) couponSet.add(l.fuelCouponNo.trim());
    });
    const fuelCouponNos = Array.from(couponSet).join(", ");

    const operatorSet = new Set<string>();
    logs.forEach((l) => {
      if (l.operatorName) operatorSet.add(l.operatorName);
    });

    return {
      success: true,
      data: {
        logCount: logs.length,
        openingSmu,
        closingSmu,
        totalHours,
        workingHours: Math.round(workingHours * 10) / 10,
        idleHours: Math.round(idleHours * 10) / 10,
        breakdownHours: Math.round(breakdownHours * 10) / 10,
        fuelLiters: Math.round(fuelLiters * 10) / 10,
        fuelDeductionCost: agreement.fuelMode === "DRY_LEASE" ? fuelDeductionCost : 0,
        fuelCouponNos,
        logDates: logs.map((l) => l.logDate.toISOString().slice(0, 10)),
        operators: Array.from(operatorSet),
      },
    };
  } catch (err: any) {
    console.error("Failed to query shift logs for agreement:", err);
    return { success: false, error: err.message || "Failed to query shift logs." };
  }
}

export async function updateRentalAgreement(formData: FormData) {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "UPDATE", "EQP_MANAGE_LEASES");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const rawData = Object.fromEntries(formData.entries());
    const validated = UpdateRentalAgreementSchema.safeParse(rawData);
    if (!validated.success) {
      return {
        success: false,
        message: validated.error.errors.map((e) => e.message).join(", "),
      };
    }

    const {
      id,
      agreementType,
      vendorOrCustomerName,
      vendorOrCustomerTin,
      licenseNumber,
      contactPhone,
      contactPerson,
      bankName,
      bankAccount,
      location,
      projectId,
      equipmentName,
      equipmentCode,
      plateNumber,
      chassisNo,
      category,
      fuelMode,
      operatorIncluded,
      operatorName,
      agreedHourlyRate,
      agreedDailyRate,
      minMonthlyHours,
      overtimeMultiplier,
      advancePaymentAmount,
      advanceRecoveryRatePercent,
      mobilizationFee,
      demobilizationFee,
      vatRate,
      whtRate,
      status,
      startDate,
      endDate,
      termsAndConditions,
    } = validated.data;

    const existing = await prisma.equipmentRentalAgreement.findUnique({
      where: { id },
    });
    if (!existing) {
      return { success: false, message: "Rental agreement not found." };
    }

    const agreementDate = new Date(startDate);
    const agreementDateEth = formatEthiopianDate(agreementDate);

    const updated = await prisma.equipmentRentalAgreement.update({
      where: { id },
      data: {
        agreementType,
        agreementDate,
        agreementDateEth,
        vendorOrCustomerName,
        vendorOrCustomerTin: vendorOrCustomerTin || null,
        licenseNumber: licenseNumber || null,
        contactPhone: contactPhone || null,
        contactPerson: contactPerson || null,
        bankName: bankName || null,
        bankAccount: bankAccount || null,
        location: location || null,
        projectId: projectId || null,
        equipmentName,
        equipmentCode: equipmentCode || null,
        plateNumber: plateNumber || null,
        chassisNo: chassisNo || null,
        category: category || null,
        fuelMode,
        operatorIncluded: Boolean(operatorIncluded),
        operatorName: operatorName || null,
        agreedHourlyRate,
        agreedDailyRate: agreedDailyRate || null,
        minMonthlyHours: minMonthlyHours || 0,
        overtimeMultiplier: overtimeMultiplier || 1.25,
        advancePaymentAmount: advancePaymentAmount || 0,
        advanceRecoveryRatePercent: advanceRecoveryRatePercent || 20,
        mobilizationFee: mobilizationFee || 0,
        demobilizationFee: demobilizationFee || 0,
        vatRate: vatRate || 15,
        whtRate: whtRate || 2,
        status,
        startDate: new Date(startDate),
        endDate: endDate ? new Date(endDate) : null,
        termsAndConditions: termsAndConditions || null,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE",
        entity: "EquipmentRentalAgreement",
        entityId: updated.id,
        changes: {
          agreementNo: updated.agreementNo,
          vendorOrCustomerName,
          status,
          agreedHourlyRate,
        },
      },
    });

    revalidatePath("/equipment/rentals");
    return { success: true, message: `Agreement ${updated.agreementNo} updated successfully.` };
  } catch (error: any) {
    console.error("Error updating rental agreement:", error);
    return { success: false, message: error.message || "Failed to update rental agreement." };
  }
}

export async function deleteRentalAgreement(id: string) {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "DELETE", "EQP_MANAGE_LEASES");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const agreement = await prisma.equipmentRentalAgreement.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            paymentCertificates: true,
          },
        },
      },
    });
    if (!agreement) {
      return { success: false, message: "Rental agreement not found." };
    }

    if (agreement.projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId || "", agreement.projectId, "EQUIPMENT_REQUESTS");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }

    if (agreement._count.paymentCertificates > 0) {
      return {
        success: false,
        message: `Cannot delete agreement ${agreement.agreementNo} because it has ${agreement._count.paymentCertificates} issued payment certificates. Cancel or complete it instead.`,
      };
    }

    await prisma.equipmentRentalAgreement.delete({
      where: { id },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE",
        entity: "EquipmentRentalAgreement",
        entityId: id,
        changes: {
          agreementNo: agreement.agreementNo,
          vendorOrCustomerName: agreement.vendorOrCustomerName,
          equipmentName: agreement.equipmentName,
        },
      },
    });

    revalidatePath("/equipment/rentals");
    return { success: true, message: `Rental agreement ${agreement.agreementNo} deleted successfully.` };
  } catch (error: any) {
    console.error("Error deleting rental agreement:", error);
    return { success: false, message: error.message || "Failed to delete rental agreement." };
  }
}

export async function deleteEquipmentPaymentCertificate(id: string) {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "DELETE", "EQP_CERTIFY_PAYMENT");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const cert = await prisma.equipmentPaymentCertificate.findUnique({
      where: { id },
      include: { agreement: true },
    });
    if (!cert) {
      return { success: false, message: "Payment certificate not found." };
    }

    if (cert.agreement?.projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId || "", cert.agreement.projectId, "EQUIPMENT_REQUESTS");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }

    await prisma.$transaction(async (tx) => {
      // Revert advance recovery if recovered on this certificate
      if (Number(cert.advanceRecoveryAmount || 0) > 0) {
        await tx.equipmentRentalAgreement.update({
          where: { id: cert.agreementId },
          data: {
            advanceRecoveredAmount: {
              decrement: Number(cert.advanceRecoveryAmount),
            },
          },
        });
      }

      await tx.equipmentPaymentCertificate.delete({
        where: { id },
      });

      await tx.auditLog.create({
        data: {
          action: "DELETE",
          entity: "EquipmentPaymentCertificate",
          entityId: id,
          changes: {
            certificateNo: cert.certificateNo,
            agreementNo: cert.agreement.agreementNo,
            netPayable: Number(cert.netPayable),
          },
        },
      });
    });

    revalidatePath("/equipment/rentals");
    return { success: true, message: `Payment Certificate ${cert.certificateNo} deleted successfully.` };
  } catch (error: any) {
    console.error("Error deleting payment certificate:", error);
    return { success: false, message: error.message || "Failed to delete payment certificate." };
  }
}


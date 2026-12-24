"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireModulePermission } from "@/lib/permissions";
import { requireProjectTaskAccess } from "@/lib/projectAccess";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import {
  calculateMonthlyRentedPayment,
  round2,
} from "@/lib/machineryOpsCalculations";

export interface DumpSlabInput {
  serNo: number;
  fromKm: number;
  toKm: number;
  ratePerM3Km: number;
}

export interface UpsertRentedAgreementInput {
  id?: string;
  agreementNo?: string;
  manualRefNo?: string;
  agreementDate: string;
  agreementType?: "HIRED_IN" | "HIRED_OUT";
  vendorOrCustomerName: string;
  ownerNameAmharic?: string;
  vendorOrCustomerTin?: string;
  licenceType: "VAT" | "TOT" | "None";
  location?: string;
  contactPhone?: string;
  contactPerson?: string;
  projectId?: string;
  category: string; // Equip Type
  mfgYear?: number | null;
  makeModel?: string;
  plateNumber: string;
  equipmentName?: string;
  kmHrReading?: number;
  capacityM3Hp?: string;
  fuelFilledLiters?: number;
  contractDuration?: string;
  status?: string;
  minHourPerDay?: number;
  fuelMode?: string;
  operatorName?: string;
  agreedHourlyRate: number; // Operational Rate birr/hr
  idleHourlyRate?: number; // Idle Rate birr/hr
  agreedDailyRate?: number; // Vehicle Day Rate
  nightDailyRate?: number; // Vehicle Night Rate
  gasOilRate?: number;
  gasOilSubsidyUnitAmt?: number;
  termsAndConditions?: string; // Remark
  preparedBy?: string;
  checkedBy?: string;
  isVoid?: boolean;
  isLocked?: boolean;
  isChecked?: boolean;
  dumpTruckSlabs?: DumpSlabInput[];
}

export interface TimeRegisterLineInput {
  rowOrder: number;
  agreementId?: string | null;
  equipmentId?: string | null;
  equipType: string;
  plateNo: string;
  firstHalfStart?: string;
  firstHalfEnd?: string;
  secondHalfStart?: string;
  secondHalfEnd?: string;
  workedHrs: number;
  idleHrs: number;
  idleReason?: string;
  downHrs: number;
  downReason?: string;
  engineInitial: number;
  engineFinal: number;
  engineDiff: number;
  fuelLtrs: number;
  hrKmReading: number;
  operator1stHalf?: string;
  operator2ndHalf?: string;
  typeOfWork?: string;
  remarks?: string;
}

export interface UpsertTimeRegisterInput {
  id?: string;
  refNo?: string;
  projectId?: string | null;
  gcDate: string;
  ethDate?: string;
  shift: "Day" | "Night";
  timeFormat: "ETH_12" | "HR_24";
  isVoid?: boolean;
  isLocked?: boolean;
  isChecked?: boolean;
  preparedBy?: string;
  checkedBy?: string;
  approvedBy?: string;
  remarks?: string;
  lines: TimeRegisterLineInput[];
}

export interface UpsertLessorAdvanceInput {
  id?: string;
  refNo?: string;
  issueDate: string;
  issueDateEth?: string;
  agreementId?: string | null;
  lessorName: string;
  equipType: string;
  plateNo: string;
  projectId?: string | null;
  projectName?: string;
  advanceAmount: number;
  returnDate?: string | null;
  returnDateEth?: string;
  isVoid?: boolean;
  isLocked?: boolean;
  isChecked?: boolean;
  remark?: string;
  preparedBy?: string;
  checkedBy?: string;
  approvedBy?: string;
  receivedBy?: string;
}

export interface IssuedMaterialLineInput {
  issueDate: string;
  issueDateEth?: string;
  sivOrVoucherNo?: string;
  itemDescription: string;
  unit?: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
  costCategory: "MATERIAL" | "MISCELLANEOUS";
  remarks?: string;
}

export interface UpsertMonthlyPaymentInput {
  id?: string;
  requestNo?: string;
  contractNo?: string;
  manualRefNo?: string;
  contractDateEth?: string;
  cpvNo?: string;
  agreementId?: string | null;
  projectId?: string | null;
  lessorName: string;
  tinNo?: string;
  licenceType: "VAT" | "TOT" | "None";
  plateNo: string;
  equipType: string;
  dateFrom: string;
  dateFromEth?: string;
  dateTo: string;
  dateToEth?: string;
  opHrs: number;
  idleHrs: number;
  downHrs: number;
  opRate: number;
  idleRate: number;
  advanceTaken: number;
  applyWht: boolean;
  whtRatePercent?: number;
  issuedMaterialsCost: number;
  miscellaneousCosts: number;
  remark?: string;
  checkedBy?: string;
  approvedBy?: string;
  authorizedBy?: string;
  status?: string;
  isVoid?: boolean;
  isLocked?: boolean;
  issuedMaterials?: IssuedMaterialLineInput[];
}

function toShortEthDate(d: Date): string {
  // Returns dd/mm/yyyy format matching legacy TNT Op-Mgt screens
  const formatted = formatEthiopianDate(d, "short");
  const match = formatted.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (match) {
    return `${match[1].padStart(2, "0")}/${match[2].padStart(2, "0")}/${match[3]}`;
  }
  return formatted.replace(" ዓ.ም", "").trim();
}

async function generateSequentialCode(prefix: string, model: "agreement" | "register" | "advance" | "payment"): Promise<string> {
  if (model === "agreement") {
    const count = await prisma.equipmentRentalAgreement.count();
    return `${String(count + 1).padStart(5, "0")}`;
  }
  if (model === "advance") {
    const count = await prisma.lessorAdvancePayment.count();
    return `${String(count + 1).padStart(5, "0")}`;
  }
  if (model === "register") {
    const count = await prisma.machineryTimeRegister.count();
    return `${prefix}${String(count + 1).padStart(5, "0")}`;
  }
  const count = await prisma.rentedMachineryPaymentRequest.count();
  const yr = new Date().getFullYear();
  return `RMP-${yr}-${String(count + 1).padStart(4, "0")}`;
}

function revalidateEquipmentPaths() {
  revalidatePath("/equipment/machinery-ops");
  revalidatePath("/equipment/rentals");
  revalidatePath("/equipment/deployment");
  revalidatePath("/equipment");
}

// ============================================================================
// 1. RENTED MACHINERIES AGREEMENT DATA ENTRY
// ============================================================================

export async function upsertRentedMachineryAgreement(
  input: UpsertRentedAgreementInput
): Promise<{ success: boolean; agreementId?: string; message?: string }> {
  try {
    const actionType = input.id ? "UPDATE" : "CREATE";
    const perm = await requireModulePermission(undefined, "EQUIPMENT", actionType, "EQP_MANAGE_LEASES");
    if (!perm.allowed) return { success: false, message: perm.message };

    if (!input.vendorOrCustomerName?.trim()) {
      return { success: false, message: "Owner / Lessor Name is required." };
    }
    if (!input.plateNumber?.trim()) {
      return { success: false, message: "Plate No is required." };
    }

    if (input.projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId || "", input.projectId, "EQUIPMENT_REQUESTS");
      if (!taskAccess.allowed) return { success: false, message: taskAccess.message };
    }

    const agDate = input.agreementDate ? new Date(input.agreementDate) : new Date();
    if (isNaN(agDate.getTime())) {
      return { success: false, message: "Invalid Agreement Date." };
    }
    const agDateEth = toShortEthDate(agDate);
    const equipDisplayName =
      input.equipmentName?.trim() ||
      [input.makeModel?.trim(), input.category?.trim()].filter(Boolean).join(" ") ||
      input.category.trim();

    if (input.id) {
      const existing = await prisma.equipmentRentalAgreement.findUnique({ where: { id: input.id } });
      if (!existing) return { success: false, message: "Agreement not found." };
      if (existing.isLocked && input.isLocked !== false) {
        return { success: false, message: "Agreement is Locked. Uncheck Locked before editing." };
      }
    }

    const result = await prisma.$transaction(async (tx) => {
      // Ensure Equipment master exists for this Plate No so time utilization links cleanly
      let equipmentId: string | null = null;
      const existingEq = await tx.equipment.findFirst({
        where: { plateNumber: input.plateNumber.trim() },
      });
      if (existingEq) {
        equipmentId = existingEq.id;
      } else {
        const eqCount = await tx.equipment.count({ where: { equipmentCode: { startsWith: "EQ-RENT-" } } });
        const newCode = `EQ-RENT-${String(eqCount + 1).padStart(4, "0")}`;
        const createdEq = await tx.equipment.create({
          data: {
            equipmentCode: newCode,
            name: equipDisplayName,
            category: input.category.trim() || "Heavy Machinery",
            plateNumber: input.plateNumber.trim(),
            model: input.makeModel?.trim() || null,
            manufacturingYear: input.mfgYear || null,
            capacity: input.capacityM3Hp?.trim() || null,
            ownership: "RENTED",
            status: input.projectId ? "DEPLOYED" : "AVAILABLE",
          },
        });
        equipmentId = createdEq.id;
      }

      const refNo = input.agreementNo?.trim() || (await generateSequentialCode("ERA-", "agreement"));

      const payload = {
        agreementNo: refNo,
        manualRefNo: input.manualRefNo?.trim() || null,
        agreementDate: agDate,
        agreementDateEth: agDateEth,
        agreementType: input.agreementType || "HIRED_IN",
        vendorOrCustomerName: input.vendorOrCustomerName.trim(),
        ownerNameAmharic: input.ownerNameAmharic?.trim() || null,
        vendorOrCustomerTin: input.vendorOrCustomerTin?.trim() || null,
        licenceType: input.licenceType || "VAT",
        location: input.location?.trim() || null,
        contactPhone: input.contactPhone?.trim() || null,
        contactPerson: input.contactPerson?.trim() || null,
        projectId: input.projectId || null,
        equipmentId,
        equipmentName: equipDisplayName,
        plateNumber: input.plateNumber.trim(),
        category: input.category.trim(),
        mfgYear: input.mfgYear || null,
        makeModel: input.makeModel?.trim() || null,
        kmHrReading: Number(input.kmHrReading || 0),
        capacityM3Hp: input.capacityM3Hp?.trim() || null,
        fuelFilledLiters: Number(input.fuelFilledLiters || 0),
        contractDuration: input.contractDuration?.trim() || "Unlimited",
        status: input.status || "ACTIVE",
        minHourPerDay: Number(input.minHourPerDay || 0),
        fuelMode: input.fuelMode || "DRY_LEASE",
        operatorName: input.operatorName?.trim() || null,
        agreedHourlyRate: Number(input.agreedHourlyRate || 0),
        idleHourlyRate: Number(input.idleHourlyRate || 0),
        agreedDailyRate: input.agreedDailyRate ? Number(input.agreedDailyRate) : 0,
        nightDailyRate: Number(input.nightDailyRate || 0),
        gasOilRate: Number(input.gasOilRate || 0),
        gasOilSubsidyUnitAmt: Number(input.gasOilSubsidyUnitAmt || 0),
        vatRate: input.licenceType === "VAT" ? 15 : input.licenceType === "TOT" ? 10 : 0,
        whtRate: 2.0,
        termsAndConditions: input.termsAndConditions?.trim() || null,
        preparedBy: input.preparedBy?.trim() || perm.username || "System",
        checkedBy: input.checkedBy?.trim() || null,
        isVoid: Boolean(input.isVoid),
        isLocked: Boolean(input.isLocked),
        isChecked: Boolean(input.isChecked),
        startDate: agDate,
      };

      let savedId: string;
      if (input.id) {
        const updated = await tx.equipmentRentalAgreement.update({
          where: { id: input.id },
          data: payload,
        });
        savedId = updated.id;
        await tx.equipmentAgreementDumpSlab.deleteMany({ where: { agreementId: savedId } });
      } else {
        const created = await tx.equipmentRentalAgreement.create({ data: payload });
        savedId = created.id;
      }

      if (input.dumpTruckSlabs && input.dumpTruckSlabs.length > 0) {
        await tx.equipmentAgreementDumpSlab.createMany({
          data: input.dumpTruckSlabs.map((s, idx) => ({
            agreementId: savedId,
            serNo: s.serNo || idx + 1,
            fromKm: Number(s.fromKm || 0),
            toKm: Number(s.toKm || 0),
            ratePerM3Km: Number(s.ratePerM3Km || 0),
          })),
        });
      }

      return savedId;
    });

    await prisma.auditLog.create({
      data: {
        userId: perm.userId || null,
        action: input.id ? "UPDATE_RENTED_AGREEMENT" : "CREATE_RENTED_AGREEMENT",
        entity: "EquipmentRentalAgreement",
        entityId: result,
        changes: {
          owner: input.vendorOrCustomerName,
          plateNumber: input.plateNumber,
          licenceType: input.licenceType,
          opRate: input.agreedHourlyRate,
          idleRate: input.idleHourlyRate,
        },
      },
    });

    revalidateEquipmentPaths();
    return { success: true, agreementId: result };
  } catch (error: any) {
    console.error("upsertRentedMachineryAgreement error:", error);
    return { success: false, message: error?.message || "Failed to save agreement." };
  }
}

export async function toggleAgreementFlags(
  id: string,
  flags: { isVoid?: boolean; isLocked?: boolean; isChecked?: boolean }
): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "UPDATE", "EQP_MANAGE_LEASES");
    if (!perm.allowed) return { success: false, message: perm.message };

    await prisma.equipmentRentalAgreement.update({
      where: { id },
      data: flags,
    });
    revalidateEquipmentPaths();
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to update flags." };
  }
}

// ============================================================================
// 2. EQUIPMENT DAILY TIME UTILIZATION REGISTER
// ============================================================================

export async function upsertMachineryTimeRegister(
  input: UpsertTimeRegisterInput
): Promise<{ success: boolean; registerId?: string; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", input.id ? "UPDATE" : "CREATE", "EQP_DISPATCH_SITE");
    if (!perm.allowed) return { success: false, message: perm.message };

    if (!input.lines || input.lines.length === 0) {
      return { success: false, message: "Add at least one equipment utilization row." };
    }

    if (input.projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId || "", input.projectId, "EQUIPMENT_REQUESTS");
      if (!taskAccess.allowed) return { success: false, message: taskAccess.message };
    }

    const gcDate = new Date(input.gcDate);
    if (isNaN(gcDate.getTime())) {
      return { success: false, message: "Invalid GC Date." };
    }
    const ethDate = input.ethDate?.trim() || toShortEthDate(gcDate);

    if (input.id) {
      const existing = await prisma.machineryTimeRegister.findUnique({ where: { id: input.id } });
      if (!existing) return { success: false, message: "Time register not found." };
      if (existing.isLocked && input.isLocked !== false) {
        return { success: false, message: "This Time Register is Locked. Unlock it first to modify." };
      }
    }

    let projPrefix = "MTR";
    if (input.projectId) {
      const proj = await prisma.project.findUnique({
        where: { id: input.projectId },
        select: { name: true },
      });
      if (proj?.name) {
        projPrefix = proj.name.replace(/[^A-Za-z]/g, "").slice(0, 3) || "MTR";
      }
    }

    const refNo = input.refNo?.trim() || (await generateSequentialCode(projPrefix, "register"));

    // Resolve Plate Nos to Rental Agreements & Equipment IDs
    const plateNos = Array.from(new Set(input.lines.map((l) => l.plateNo.trim()).filter(Boolean)));
    const [matchedAgreements, matchedEquipments] = await Promise.all([
      prisma.equipmentRentalAgreement.findMany({
        where: { plateNumber: { in: plateNos }, isVoid: false },
        orderBy: { createdAt: "desc" },
      }),
      prisma.equipment.findMany({
        where: { plateNumber: { in: plateNos } },
      }),
    ]);

    const agreementByPlate = new Map<string, string>();
    matchedAgreements.forEach((a) => {
      if (a.plateNumber && !agreementByPlate.has(a.plateNumber.toUpperCase())) {
        agreementByPlate.set(a.plateNumber.toUpperCase(), a.id);
      }
    });
    const equipByPlate = new Map<string, string>();
    matchedEquipments.forEach((e) => {
      if (e.plateNumber && !equipByPlate.has(e.plateNumber.toUpperCase())) {
        equipByPlate.set(e.plateNumber.toUpperCase(), e.id);
      }
    });

    const savedId = await prisma.$transaction(async (tx) => {
      let regId = input.id;
      const headerData = {
        refNo,
        projectId: input.projectId || null,
        gcDate,
        ethDate,
        shift: input.shift || "Day",
        timeFormat: input.timeFormat || "ETH_12",
        isVoid: Boolean(input.isVoid),
        isLocked: Boolean(input.isLocked),
        isChecked: Boolean(input.isChecked),
        preparedBy: input.preparedBy?.trim() || perm.username || "Site Timekeeper",
        checkedBy: input.checkedBy?.trim() || null,
        approvedBy: input.approvedBy?.trim() || null,
        remarks: input.remarks?.trim() || null,
      };

      if (regId) {
        await tx.machineryTimeRegister.update({ where: { id: regId }, data: headerData });
        await tx.machineryTimeRegisterLine.deleteMany({ where: { registerId: regId } });
      } else {
        const created = await tx.machineryTimeRegister.create({ data: headerData });
        regId = created.id;
      }

      await tx.machineryTimeRegisterLine.createMany({
        data: input.lines.map((line, index) => {
          const upperPlate = line.plateNo.trim().toUpperCase();
          const engIni = Number(line.engineInitial || 0);
          const engFin = Number(line.engineFinal || 0);
          const engDiff = engFin > engIni ? round2(engFin - engIni) : round2(Number(line.engineDiff || 0));

          return {
            registerId: regId!,
            rowOrder: line.rowOrder || index + 1,
            agreementId: line.agreementId || agreementByPlate.get(upperPlate) || null,
            equipmentId: line.equipmentId || equipByPlate.get(upperPlate) || null,
            equipType: line.equipType.trim(),
            plateNo: line.plateNo.trim(),
            firstHalfStart: line.firstHalfStart?.trim() || null,
            firstHalfEnd: line.firstHalfEnd?.trim() || null,
            secondHalfStart: line.secondHalfStart?.trim() || null,
            secondHalfEnd: line.secondHalfEnd?.trim() || null,
            workedHrs: round2(line.workedHrs),
            idleHrs: round2(line.idleHrs),
            idleReason: line.idleReason?.trim() || null,
            downHrs: round2(line.downHrs),
            downReason: line.downReason?.trim() || null,
            engineInitial: round2(engIni),
            engineFinal: round2(engFin),
            engineDiff: engDiff,
            fuelLtrs: round2(line.fuelLtrs),
            hrKmReading: round2(line.hrKmReading),
            operator1stHalf: line.operator1stHalf?.trim() || null,
            operator2ndHalf: line.operator2ndHalf?.trim() || null,
            typeOfWork: line.typeOfWork?.trim() || "Miscellaneous",
            remarks: line.remarks?.trim() || null,
          };
        }),
      });

      return regId!;
    });

    await prisma.auditLog.create({
      data: {
        userId: perm.userId || null,
        action: input.id ? "UPDATE_TIME_REGISTER" : "CREATE_TIME_REGISTER",
        entity: "MachineryTimeRegister",
        entityId: savedId,
        changes: {
          refNo,
          shift: input.shift,
          ethDate,
          rowCount: input.lines.length,
        },
      },
    });

    revalidateEquipmentPaths();
    return { success: true, registerId: savedId };
  } catch (error: any) {
    console.error("upsertMachineryTimeRegister error:", error);
    return { success: false, message: error?.message || "Failed to save Equipment Time Register." };
  }
}

export async function toggleTimeRegisterFlags(
  id: string,
  flags: { isVoid?: boolean; isLocked?: boolean; isChecked?: boolean }
): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "UPDATE", "EQP_DISPATCH_SITE");
    if (!perm.allowed) return { success: false, message: perm.message };

    await prisma.machineryTimeRegister.update({ where: { id }, data: flags });
    revalidateEquipmentPaths();
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to update flags." };
  }
}

export async function deleteMachineryTimeRegister(id: string): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "DELETE", "EQP_DISPATCH_SITE");
    if (!perm.allowed) return { success: false, message: perm.message };

    const reg = await prisma.machineryTimeRegister.findUnique({ where: { id } });
    if (!reg) return { success: false, message: "Time register not found." };
    if (reg.isLocked) return { success: false, message: "Locked time registers cannot be deleted." };

    await prisma.machineryTimeRegister.delete({ where: { id } });
    revalidateEquipmentPaths();
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to delete time register." };
  }
}

// ============================================================================
// 3. LESSORS' ADVANCE PAYMENT
// ============================================================================

export async function upsertLessorAdvancePayment(
  input: UpsertLessorAdvanceInput
): Promise<{ success: boolean; advanceId?: string; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", input.id ? "UPDATE" : "CREATE", "EQP_MANAGE_LEASES");
    if (!perm.allowed) return { success: false, message: perm.message };

    if (!input.lessorName?.trim() || !input.plateNo?.trim()) {
      return { success: false, message: "Lessor Name and Plate No are required." };
    }
    if (!input.advanceAmount || Number(input.advanceAmount) <= 0) {
      return { success: false, message: "Advance Amount must be greater than zero." };
    }

    const issueDate = new Date(input.issueDate);
    if (isNaN(issueDate.getTime())) return { success: false, message: "Invalid Issue Date." };
    const issueDateEth = input.issueDateEth?.trim() || toShortEthDate(issueDate);

    const returnDate = input.returnDate ? new Date(input.returnDate) : null;
    const returnDateEth =
      input.returnDateEth?.trim() || (returnDate && !isNaN(returnDate.getTime()) ? toShortEthDate(returnDate) : null);

    if (input.id) {
      const existing = await prisma.lessorAdvancePayment.findUnique({ where: { id: input.id } });
      if (!existing) return { success: false, message: "Advance record not found." };
      if (existing.isLocked && input.isLocked !== false) {
        return { success: false, message: "Advance Payment is Locked. Uncheck Locked first to edit." };
      }
    }

    const refNo = input.refNo?.trim() || (await generateSequentialCode("", "advance"));
    const matchedAgreement =
      input.agreementId ||
      (
        await prisma.equipmentRentalAgreement.findFirst({
          where: { plateNumber: input.plateNo.trim(), isVoid: false },
          orderBy: { createdAt: "desc" },
          select: { id: true },
        })
      )?.id ||
      null;

    let projectName = input.projectName?.trim() || null;
    if (input.projectId && !projectName) {
      const p = await prisma.project.findUnique({ where: { id: input.projectId }, select: { name: true } });
      projectName = p?.name || null;
    }

    const data = {
      refNo,
      issueDate,
      issueDateEth,
      agreementId: matchedAgreement,
      lessorName: input.lessorName.trim(),
      equipType: input.equipType.trim(),
      plateNo: input.plateNo.trim(),
      projectId: input.projectId || null,
      projectName,
      advanceAmount: round2(input.advanceAmount),
      returnDate,
      returnDateEth,
      isVoid: Boolean(input.isVoid),
      isLocked: Boolean(input.isLocked),
      isChecked: Boolean(input.isChecked),
      remark: input.remark?.trim() || null,
      preparedBy: input.preparedBy?.trim() || perm.username || "System",
      checkedBy: input.checkedBy?.trim() || null,
      approvedBy: input.approvedBy?.trim() || null,
      receivedBy: input.receivedBy?.trim() || null,
    };

    const saved = input.id
      ? await prisma.lessorAdvancePayment.update({ where: { id: input.id }, data })
      : await prisma.lessorAdvancePayment.create({ data });

    await prisma.auditLog.create({
      data: {
        userId: perm.userId || null,
        action: input.id ? "UPDATE_LESSOR_ADVANCE" : "CREATE_LESSOR_ADVANCE",
        entity: "LessorAdvancePayment",
        entityId: saved.id,
        changes: {
          refNo,
          lessorName: input.lessorName,
          plateNo: input.plateNo,
          advanceAmount: data.advanceAmount,
        },
      },
    });

    revalidateEquipmentPaths();
    return { success: true, advanceId: saved.id };
  } catch (error: any) {
    console.error("upsertLessorAdvancePayment error:", error);
    return { success: false, message: error?.message || "Failed to save Lessor Advance Payment." };
  }
}

export async function toggleAdvanceFlags(
  id: string,
  flags: { isVoid?: boolean; isLocked?: boolean; isChecked?: boolean }
): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "UPDATE", "EQP_MANAGE_LEASES");
    if (!perm.allowed) return { success: false, message: perm.message };

    await prisma.lessorAdvancePayment.update({ where: { id }, data: flags });
    revalidateEquipmentPaths();
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to update flags." };
  }
}

export async function deleteLessorAdvancePayment(id: string): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "DELETE", "EQP_MANAGE_LEASES");
    if (!perm.allowed) return { success: false, message: perm.message };

    const rec = await prisma.lessorAdvancePayment.findUnique({ where: { id } });
    if (!rec) return { success: false, message: "Advance record not found." };
    if (rec.isLocked) return { success: false, message: "Locked advance records cannot be deleted." };

    await prisma.lessorAdvancePayment.delete({ where: { id } });
    revalidateEquipmentPaths();
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to delete advance payment." };
  }
}

// ============================================================================
// 4. MONTHLY RENTED MACHINERIES PAYMENT REQUEST & REPORT AGGREGATION
// ============================================================================

export async function pullUtilizationAndAdvancesForPeriod(params: {
  plateNo: string;
  dateFrom: string;
  dateTo: string;
}): Promise<{
  success: boolean;
  data?: {
    opHrs: number;
    idleHrs: number;
    downHrs: number;
    advanceTaken: number;
    registerCount: number;
    advanceCount: number;
  };
  message?: string;
}> {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "READ");
    if (!perm.allowed) return { success: false, message: perm.message };

    const start = new Date(params.dateFrom);
    start.setHours(0, 0, 0, 0);
    const end = new Date(params.dateTo);
    end.setHours(23, 59, 59, 999);

    const [lines, advances] = await Promise.all([
      prisma.machineryTimeRegisterLine.findMany({
        where: {
          plateNo: params.plateNo.trim(),
          register: {
            isVoid: false,
            gcDate: { gte: start, lte: end },
          },
        },
        select: { workedHrs: true, idleHrs: true, downHrs: true, registerId: true },
      }),
      prisma.lessorAdvancePayment.findMany({
        where: {
          plateNo: params.plateNo.trim(),
          isVoid: false,
          issueDate: { gte: start, lte: end },
        },
        select: { advanceAmount: true },
      }),
    ]);

    const opHrs = round2(lines.reduce((s, l) => s + Number(l.workedHrs || 0), 0));
    const idleHrs = round2(lines.reduce((s, l) => s + Number(l.idleHrs || 0), 0));
    const downHrs = round2(lines.reduce((s, l) => s + Number(l.downHrs || 0), 0));
    const advanceTaken = round2(advances.reduce((s, a) => s + Number(a.advanceAmount || 0), 0));

    return {
      success: true,
      data: {
        opHrs,
        idleHrs,
        downHrs,
        advanceTaken,
        registerCount: new Set(lines.map((l) => l.registerId)).size,
        advanceCount: advances.length,
      },
    };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to pull utilization & advances." };
  }
}

export async function upsertMonthlyPaymentRequest(
  input: UpsertMonthlyPaymentInput
): Promise<{ success: boolean; paymentId?: string; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", input.id ? "UPDATE" : "CREATE", "EQP_CERTIFY_PAYMENT");
    if (!perm.allowed) return { success: false, message: perm.message };

    if (!input.lessorName?.trim() || !input.plateNo?.trim()) {
      return { success: false, message: "Lessor Name and Plate No are required." };
    }

    const dFrom = new Date(input.dateFrom);
    const dTo = new Date(input.dateTo);
    if (isNaN(dFrom.getTime()) || isNaN(dTo.getTime())) {
      return { success: false, message: "Valid Date From and Date To are required." };
    }

    if (input.id) {
      const existing = await prisma.rentedMachineryPaymentRequest.findUnique({ where: { id: input.id } });
      if (!existing) return { success: false, message: "Payment Request not found." };
      if (existing.isLocked && input.isLocked !== false) {
        return { success: false, message: "This Payment Request is Locked. Uncheck Locked before editing." };
      }
    }

    const materialLines = input.issuedMaterials || [];
    const computedMaterialsFromLines = materialLines
      .filter((m) => m.costCategory === "MATERIAL")
      .reduce((s, m) => s + Number(m.totalCost || m.quantity * m.unitCost || 0), 0);
    const computedMiscFromLines = materialLines
      .filter((m) => m.costCategory === "MISCELLANEOUS")
      .reduce((s, m) => s + Number(m.totalCost || m.quantity * m.unitCost || 0), 0);

    const issuedMaterialsCost =
      materialLines.length > 0 ? round2(computedMaterialsFromLines) : round2(input.issuedMaterialsCost);
    const miscellaneousCosts =
      materialLines.length > 0 ? round2(computedMiscFromLines) : round2(input.miscellaneousCosts);

    const calc = calculateMonthlyRentedPayment({
      opHrs: input.opHrs,
      idleHrs: input.idleHrs,
      downHrs: input.downHrs,
      opRate: input.opRate,
      idleRate: input.idleRate,
      advanceTaken: input.advanceTaken,
      licenceType: input.licenceType,
      applyWht: input.applyWht,
      whtRatePercent: input.whtRatePercent ?? 2,
      issuedMaterialsCost,
      miscellaneousCosts,
    });

    const requestNo = input.requestNo?.trim() || (await generateSequentialCode("", "payment"));
    const dateFromEth = input.dateFromEth?.trim() || toShortEthDate(dFrom);
    const dateToEth = input.dateToEth?.trim() || toShortEthDate(dTo);

    const savedId = await prisma.$transaction(async (tx) => {
      const data = {
        requestNo,
        contractNo: input.contractNo?.trim() || null,
        manualRefNo: input.manualRefNo?.trim() || null,
        contractDateEth: input.contractDateEth?.trim() || null,
        cpvNo: input.cpvNo?.trim() || null,
        agreementId: input.agreementId || null,
        projectId: input.projectId || null,
        lessorName: input.lessorName.trim(),
        tinNo: input.tinNo?.trim() || null,
        licenceType: input.licenceType || "VAT",
        plateNo: input.plateNo.trim(),
        equipType: input.equipType.trim(),
        dateFrom: dFrom,
        dateFromEth,
        dateTo: dTo,
        dateToEth,
        opHrs: calc.opHrs,
        idleHrs: calc.idleHrs,
        downHrs: calc.downHrs,
        opRate: calc.opRate,
        idleRate: calc.idleRate,
        amountOpHrs: calc.amountOpHrs,
        amountIdleHrs: calc.amountIdleHrs,
        workExecutedTotal: calc.workExecutedTotal,
        advanceTaken: calc.advanceTaken,
        totalLessAdvance: calc.totalLessAdvance,
        taxRatePercent: calc.taxRatePercent,
        vatOrTotAmount: calc.vatOrTotAmount,
        invoiceFromCustomer: calc.invoiceFromCustomer,
        applyWht: calc.applyWht,
        whtRatePercent: calc.whtRatePercent,
        withholdingTax: calc.withholdingTax,
        issuedMaterialsCost: calc.issuedMaterialsCost,
        miscellaneousCosts: calc.miscellaneousCosts,
        netPayment: calc.netPayment,
        invoiceToCustomer: calc.invoiceToCustomer,
        remark: input.remark?.trim() || null,
        checkedBy: input.checkedBy?.trim() || null,
        approvedBy: input.approvedBy?.trim() || null,
        authorizedBy: input.authorizedBy?.trim() || null,
        status: input.status || "DRAFT",
        isVoid: Boolean(input.isVoid),
        isLocked: Boolean(input.isLocked),
      };

      let pid = input.id;
      if (pid) {
        await tx.rentedMachineryPaymentRequest.update({ where: { id: pid }, data });
        await tx.rentedMachineryIssuedMaterial.deleteMany({ where: { paymentRequestId: pid } });
      } else {
        const created = await tx.rentedMachineryPaymentRequest.create({ data });
        pid = created.id;
      }

      if (materialLines.length > 0) {
        await tx.rentedMachineryIssuedMaterial.createMany({
          data: materialLines.map((m) => {
            const mDate = m.issueDate ? new Date(m.issueDate) : dTo;
            const qty = round2(m.quantity || 1);
            const unitCost = round2(m.unitCost || 0);
            const totalCost = round2(m.totalCost || qty * unitCost);
            return {
              paymentRequestId: pid!,
              issueDate: mDate,
              issueDateEth: m.issueDateEth?.trim() || toShortEthDate(mDate),
              sivOrVoucherNo: m.sivOrVoucherNo?.trim() || null,
              itemDescription: m.itemDescription.trim(),
              unit: m.unit?.trim() || "Pcs",
              quantity: qty,
              unitCost,
              totalCost,
              costCategory: m.costCategory || "MATERIAL",
              remarks: m.remarks?.trim() || null,
            };
          }),
        });
      }

      return pid!;
    });

    await prisma.auditLog.create({
      data: {
        userId: perm.userId || null,
        action: input.id ? "UPDATE_RENTED_PAYMENT_REQUEST" : "CREATE_RENTED_PAYMENT_REQUEST",
        entity: "RentedMachineryPaymentRequest",
        entityId: savedId,
        changes: {
          requestNo,
          lessorName: input.lessorName,
          plateNo: input.plateNo,
          workExecutedTotal: calc.workExecutedTotal,
          netPayment: calc.netPayment,
        },
      },
    });

    revalidateEquipmentPaths();
    return { success: true, paymentId: savedId };
  } catch (error: any) {
    console.error("upsertMonthlyPaymentRequest error:", error);
    return { success: false, message: error?.message || "Failed to save Monthly Payment Request." };
  }
}

export async function transitionPaymentRequestStatus(
  id: string,
  payload: {
    status?: "DRAFT" | "CHECKED" | "APPROVED" | "POSTED" | "HANDED_OVER";
    isVoid?: boolean;
    isLocked?: boolean;
    cpvNo?: string;
    checkedBy?: string;
    approvedBy?: string;
    authorizedBy?: string;
  }
): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "APPROVE", "EQP_CERTIFY_PAYMENT");
    if (!perm.allowed) return { success: false, message: perm.message };

    await prisma.rentedMachineryPaymentRequest.update({
      where: { id },
      data: payload,
    });
    revalidateEquipmentPaths();
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to update status." };
  }
}

export async function deleteRentedMachineryAgreement(id: string): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "DELETE", "EQP_MANAGE_LEASES");
    if (!perm.allowed) return { success: false, message: perm.message };

    const ag = await prisma.equipmentRentalAgreement.findUnique({
      where: { id },
      include: { _count: { select: { paymentCertificates: true, monthlyPaymentRequests: true } } },
    });
    if (!ag) return { success: false, message: "Agreement not found." };
    if (ag.isLocked) return { success: false, message: "Locked agreements cannot be deleted." };
    if (ag._count.paymentCertificates > 0 || ag._count.monthlyPaymentRequests > 0) {
      return { success: false, message: "Cannot delete agreement with existing payment certificates or requests. Mark Void instead." };
    }

    await prisma.equipmentRentalAgreement.delete({ where: { id } });
    revalidateEquipmentPaths();
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to delete agreement." };
  }
}

export async function postMonthlyPaymentToFinance(paymentId: string): Promise<{
  success: boolean;
  voucherNo?: string;
  message?: string;
}> {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "APPROVE", "EQP_CERTIFY_PAYMENT");
    if (!perm.allowed) return { success: false, message: perm.message };

    const req = await prisma.rentedMachineryPaymentRequest.findUnique({
      where: { id: paymentId },
      include: { agreement: true, project: true },
    });
    if (!req) return { success: false, message: "Monthly payment request not found." };
    if (req.isVoid) return { success: false, message: "Voided payment requests cannot be posted to Finance." };
    if (req.cpvNo && req.status === "POSTED") {
      return { success: false, message: `Already posted to Finance with CPV/Voucher ${req.cpvNo}.` };
    }

    const now = new Date();
    const yr = now.getFullYear();
    const prefix = `PV-${yr}-`;
    const lastPv = await prisma.paymentVoucher.findFirst({
      where: { voucherNo: { startsWith: prefix } },
      orderBy: { voucherNo: "desc" },
      select: { voucherNo: true },
    });
    let seq = 1;
    if (lastPv?.voucherNo) {
      const parsed = parseInt(lastPv.voucherNo.split("-")[2], 10);
      if (!isNaN(parsed)) seq = parsed + 1;
    }
    const voucherNo = `${prefix}${String(seq).padStart(4, "0")}`;
    const voucherDateEth = toShortEthDate(now);

    const grossAmount = Number(req.workExecutedTotal);
    const vatRate = Number(req.taxRatePercent);
    const vatAmount = Number(req.vatOrTotAmount);
    const totalInvoiceAmount = Number(req.invoiceFromCustomer);
    const whtRate = req.applyWht ? Number(req.whtRatePercent) : 0;
    const whtAmount = Number(req.withholdingTax);
    const advanceRecovery = Number(req.advanceTaken);
    const otherDeductions = Number(req.issuedMaterialsCost) + Number(req.miscellaneousCosts);
    const netPayable = Number(req.netPayment);

    await prisma.$transaction(async (tx) => {
      await tx.paymentVoucher.create({
        data: {
          voucherNo,
          voucherDate: now,
          voucherDateEth,
          payeeType: "SUPPLIER",
          payeeName: req.lessorName,
          payeeNameAmharic: req.agreement?.ownerNameAmharic || null,
          payeeTin: req.tinNo || null,
          bankName: req.agreement?.bankName || "Commercial Bank of Ethiopia",
          bankAccountNo: req.agreement?.bankAccount || null,
          paymentMethod: "BANK_TRANSFER",
          projectId: req.projectId || null,
          invoiceRef: req.requestNo,
          poNumber: req.contractNo || null,
          description: `Monthly Rented Machinery Payment (${req.requestNo}) for ${req.equipType} Plate ${req.plateNo} [${req.dateFromEth} - ${req.dateToEth} E.C.]`,
          category: "EQUIPMENT_RENTAL",
          grossAmount,
          vatRate,
          vatAmount,
          totalInvoiceAmount,
          whtRate,
          whtAmount,
          advanceRecovery,
          otherDeductions,
          netPayable,
          currency: "ETB",
          status: "APPROVED",
          preparedBy: req.checkedBy || perm.username || "Equipment Operations",
          auditedBy: req.approvedBy || null,
          approvedBy: req.authorizedBy || perm.username || "Equipment Director",
          remarks: req.remark || null,
        },
      });

      await tx.rentedMachineryPaymentRequest.update({
        where: { id: req.id },
        data: {
          cpvNo: voucherNo,
          status: "POSTED",
          isLocked: true,
        },
      });
    });

    await prisma.auditLog.create({
      data: {
        userId: perm.userId || null,
        action: "POST_RENTED_PAYMENT_TO_FINANCE",
        entity: "RentedMachineryPaymentRequest",
        entityId: req.id,
        changes: { requestNo: req.requestNo, voucherNo, netPayable },
      },
    });

    revalidateEquipmentPaths();
    revalidatePath("/finance/payables");
    return { success: true, voucherNo };
  } catch (error: any) {
    console.error("postMonthlyPaymentToFinance error:", error);
    return { success: false, message: error?.message || "Failed to post payment to Finance." };
  }
}

export async function deleteMonthlyPaymentRequest(id: string): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "DELETE", "EQP_CERTIFY_PAYMENT");
    if (!perm.allowed) return { success: false, message: perm.message };

    const req = await prisma.rentedMachineryPaymentRequest.findUnique({ where: { id } });
    if (!req) return { success: false, message: "Payment request not found." };
    if (req.isLocked) return { success: false, message: "Locked payment requests cannot be deleted." };

    await prisma.rentedMachineryPaymentRequest.delete({ where: { id } });
    revalidateEquipmentPaths();
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to delete payment request." };
  }
}

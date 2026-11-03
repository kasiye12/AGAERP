"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireModulePermission } from "@/lib/permissions";
import { requireProjectTaskAccess } from "@/lib/projectAccess";
import {
  UpdateFuelDispenseLogSchema,
  UpdateFuelBowserSchema,
} from "@/lib/validation";

export async function getNextFuelVoucherNumber(projectCode?: string) {
  try {
    const codeTag = projectCode ? projectCode.replace("PRJ-", "").split("-")[0] : "HQ";
    const count = await prisma.fuelDispenseLog.count();
    return `FIV/${codeTag}/2026/${String(count + 1).padStart(4, "0")}`;
  } catch (error) {
    console.error("Error generating fuel voucher number:", error);
    return `FIV/2026/0001`;
  }
}

export async function getNextIntakeNumber() {
  try {
    const count = await prisma.fuelIntakeRecord.count();
    return `FIN-2026-${String(count + 1).padStart(4, "0")}`;
  } catch (error) {
    console.error("Error generating intake number:", error);
    return `FIN-2026-0001`;
  }
}

export async function getNextDipstickAuditCode() {
  try {
    const count = await prisma.fuelDipstickReconciliation.count();
    return `FDIP-2026-${String(count + 1).padStart(4, "0")}`;
  } catch (error) {
    console.error("Error generating dipstick audit code:", error);
    return `FDIP-2026-0001`;
  }
}

export async function getNextBowserCode(projectCode?: string) {
  try {
    const codeTag = projectCode ? projectCode.replace("PRJ-", "").split("-")[0] : "SITE";
    const count = await prisma.fuelBowser.count();
    return `FB-${codeTag}-${String(count + 1).padStart(2, "0")}`;
  } catch (error) {
    console.error("Error generating bowser code:", error);
    return `FB-SITE-01`;
  }
}

// Benchmark consumption map
const BENCHMARK_RATES: Record<string, { rate: number; unit: "L/hr" | "km/L" }> = {
  HEAVY_EXCAVATOR: { rate: 24.0, unit: "L/hr" },
  BULLDOZER: { rate: 40.0, unit: "L/hr" },
  WHEEL_LOADER: { rate: 22.0, unit: "L/hr" },
  MOTOR_GRADER: { rate: 18.0, unit: "L/hr" },
  DUMP_TRUCK: { rate: 2.5, unit: "km/L" },
  GENERATOR: { rate: 30.0, unit: "L/hr" },
  CRUSHER: { rate: 45.0, unit: "L/hr" },
  LIGHT_VEHICLE: { rate: 8.5, unit: "km/L" },
};

export async function issueFuelDispenseLog(formData: {
  bowserId: string;
  equipmentId?: string;
  equipmentCode: string;
  equipmentName: string;
  equipmentCategory: string;
  meterBefore: number;
  meterAfter: number;
  quantityLiters?: number;
  unitPriceETB?: number;
  currentSMU?: number;
  previousSMU?: number;
  currentOdometer?: number;
  previousOdometer?: number;
  workActivity: string;
  siteLocation: string;
  equipmentOperator: string;
  dispenserOperator: string;
  verifiedBy?: string;
  approvedBy?: string;
  remarks?: string;
}) {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "WRITE", "EQP_DISPATCH_SITE");
    if (!perm.allowed) {
      return { success: false, error: perm.message };
    }

    const bowser = await prisma.fuelBowser.findUnique({
      where: { id: formData.bowserId },
      include: { project: true },
    });
    if (!bowser) {
      return { success: false, error: "Fuel Bowser / Tank not found." };
    }

    if (bowser.projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId || "", bowser.projectId, "EQUIPMENT_REQUESTS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message };
      }
    }

    const calculatedQty =
      formData.quantityLiters && formData.quantityLiters > 0
        ? formData.quantityLiters
        : Number((formData.meterAfter - formData.meterBefore).toFixed(2));

    if (calculatedQty <= 0) {
      return { success: false, error: "Dispensed quantity must be greater than zero." };
    }

    if (Number(bowser.currentFuelBalance) < calculatedQty) {
      return {
        success: false,
        error: `Insufficient fuel in ${bowser.name}. Available balance is ${Number(bowser.currentFuelBalance).toLocaleString()} L, but requested ${calculatedQty.toLocaleString()} L.`,
      };
    }

    // Operating hours calculation
    let operatingHoursDiff: number | null = null;
    let burnRatePerHour: number | null = null;
    if (
      formData.currentSMU !== undefined &&
      formData.previousSMU !== undefined &&
      formData.currentSMU > formData.previousSMU
    ) {
      operatingHoursDiff = Number((formData.currentSMU - formData.previousSMU).toFixed(2));
      if (operatingHoursDiff > 0) {
        burnRatePerHour = Number((calculatedQty / operatingHoursDiff).toFixed(2));
      }
    }

    // Distance calculation for trucks/vehicles
    let distanceDiffKm: number | null = null;
    let efficiencyKmPerL: number | null = null;
    if (
      formData.currentOdometer !== undefined &&
      formData.previousOdometer !== undefined &&
      formData.currentOdometer > formData.previousOdometer
    ) {
      distanceDiffKm = formData.currentOdometer - formData.previousOdometer;
      if (calculatedQty > 0) {
        efficiencyKmPerL = Number((distanceDiffKm / calculatedQty).toFixed(2));
      }
    }

    // Benchmark comparison & anomaly detection
    const benchmark = BENCHMARK_RATES[formData.equipmentCategory];
    const benchmarkRate = benchmark ? benchmark.rate : null;
    let anomalyStatus = "NORMAL";

    if (burnRatePerHour && benchmarkRate && benchmark?.unit === "L/hr") {
      if (burnRatePerHour > benchmarkRate * 1.2) {
        anomalyStatus = "HIGH_CONSUMPTION";
      }
    } else if (efficiencyKmPerL && benchmarkRate && benchmark?.unit === "km/L") {
      if (efficiencyKmPerL < benchmarkRate * 0.75) {
        anomalyStatus = "HIGH_CONSUMPTION";
      }
    }

    const unitPrice = formData.unitPriceETB || 96.5;
    const totalValue = Number((calculatedQty * unitPrice).toFixed(2));
    const voucherNumber = await getNextFuelVoucherNumber(bowser.project?.code);

    const result = await prisma.$transaction(async (tx) => {
      const log = await tx.fuelDispenseLog.create({
        data: {
          voucherNumber,
          bowserId: formData.bowserId,
          equipmentId: formData.equipmentId || null,
          equipmentCode: formData.equipmentCode,
          equipmentName: formData.equipmentName,
          equipmentCategory: formData.equipmentCategory,
          meterBefore: formData.meterBefore,
          meterAfter: formData.meterAfter,
          quantityLiters: calculatedQty,
          unitPriceETB: unitPrice,
          totalValueETB: totalValue,
          currentSMU: formData.currentSMU ?? null,
          previousSMU: formData.previousSMU ?? null,
          currentOdometer: formData.currentOdometer ?? null,
          previousOdometer: formData.previousOdometer ?? null,
          operatingHoursDiff,
          distanceDiffKm,
          burnRatePerHour,
          efficiencyKmPerL,
          benchmarkRate,
          anomalyStatus,
          workActivity: formData.workActivity,
          siteLocation: formData.siteLocation,
          equipmentOperator: formData.equipmentOperator,
          dispenserOperator: formData.dispenserOperator,
          verifiedBy: formData.verifiedBy || null,
          approvedBy: formData.approvedBy || null,
          remarks: formData.remarks || null,
          status: anomalyStatus === "HIGH_CONSUMPTION" ? "FLAGGED_AUDIT" : "ISSUED",
        },
      });

      // Update bowser balance and flow meter totalizer
      await tx.fuelBowser.update({
        where: { id: formData.bowserId },
        data: {
          currentFuelBalance: {
            decrement: calculatedQty,
          },
          meterCurrentTotalizer: formData.meterAfter,
        },
      });

      // Audit Log
      await tx.auditLog.create({
        data: {
          action: "CREATE",
          entity: "FuelDispenseLog",
          entityId: log.id,
          changes: {
            voucherNumber,
            bowserCode: bowser.bowserCode,
            equipmentCode: formData.equipmentCode,
            quantityLiters: calculatedQty,
            burnRatePerHour,
            anomalyStatus,
            newBowserBalance: Number(bowser.currentFuelBalance) - calculatedQty,
          },
        },
      });

      return log;
    });

    revalidatePath("/equipment/fuel");
    return { success: true, log: result };
  } catch (error: any) {
    console.error("Error issuing fuel dispense voucher:", error);
    return { success: false, error: error.message || "Failed to issue fuel dispense log." };
  }
}

export async function recordFuelIntake(formData: {
  bowserId: string;
  supplierName: string;
  deliveryNoteNumber: string;
  quantityLiters: number;
  unitPriceETB: number;
  intakeDate?: string;
  meterReadingBefore?: number;
  meterReadingAfter?: number;
  densityCheck?: number;
  waterDipCheck?: boolean;
  receivedBy: string;
  verifiedBy?: string;
  invoiceRef?: string;
  remarks?: string;
}) {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "WRITE", "EQP_DISPATCH_SITE");
    if (!perm.allowed) {
      return { success: false, error: perm.message };
    }

    const bowser = await prisma.fuelBowser.findUnique({
      where: { id: formData.bowserId },
    });
    if (!bowser) {
      return { success: false, error: "Fuel Bowser / Storage Depot not found." };
    }

    if (bowser.projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId || "", bowser.projectId, "EQUIPMENT_REQUESTS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message };
      }
    }

    if (formData.quantityLiters <= 0) {
      return { success: false, error: "Intake quantity must be greater than zero." };
    }

    const totalCost = Number((formData.quantityLiters * formData.unitPriceETB).toFixed(2));
    const intakeNumber = await getNextIntakeNumber();

    const result = await prisma.$transaction(async (tx) => {
      const record = await tx.fuelIntakeRecord.create({
        data: {
          intakeNumber,
          bowserId: formData.bowserId,
          supplierName: formData.supplierName,
          deliveryNoteNumber: formData.deliveryNoteNumber,
          quantityLiters: formData.quantityLiters,
          unitPriceETB: formData.unitPriceETB,
          totalCostETB: totalCost,
          intakeDate: formData.intakeDate ? new Date(formData.intakeDate) : new Date(),
          meterReadingBefore: formData.meterReadingBefore ?? null,
          meterReadingAfter: formData.meterReadingAfter ?? null,
          densityCheck: formData.densityCheck ?? null,
          waterDipCheck: formData.waterDipCheck ?? false,
          receivedBy: formData.receivedBy,
          verifiedBy: formData.verifiedBy || null,
          invoiceRef: formData.invoiceRef || null,
          remarks: formData.remarks || null,
        },
      });

      // Increment bowser balance
      await tx.fuelBowser.update({
        where: { id: formData.bowserId },
        data: {
          currentFuelBalance: {
            increment: formData.quantityLiters,
          },
        },
      });

      // Audit Log
      await tx.auditLog.create({
        data: {
          action: "CREATE",
          entity: "FuelIntakeRecord",
          entityId: record.id,
          changes: {
            intakeNumber,
            bowserCode: bowser.bowserCode,
            supplierName: formData.supplierName,
            quantityLiters: formData.quantityLiters,
            totalCostETB: totalCost,
            newBowserBalance: Number(bowser.currentFuelBalance) + formData.quantityLiters,
          },
        },
      });

      return record;
    });

    revalidatePath("/equipment/fuel");
    return { success: true, record: result };
  } catch (error: any) {
    console.error("Error recording fuel intake:", error);
    return { success: false, error: error.message || "Failed to record fuel intake." };
  }
}

export async function recordDipstickReconciliation(formData: {
  bowserId: string;
  shiftType: string;
  dipstickHeightCm: number;
  dipstickLiters: number;
  flowMeterReading: number;
  inspectorName: string;
  bowserOperatorName: string;
  notes?: string;
  syncBowserBalance?: boolean;
}) {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "WRITE", "EQP_DISPATCH_SITE");
    if (!perm.allowed) {
      return { success: false, error: perm.message };
    }

    const bowser = await prisma.fuelBowser.findUnique({
      where: { id: formData.bowserId },
    });
    if (!bowser) {
      return { success: false, error: "Fuel Bowser / Storage Depot not found." };
    }

    if (bowser.projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId || "", bowser.projectId, "EQUIPMENT_REQUESTS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message };
      }
    }

    const ledgerExpected = Number(bowser.currentFuelBalance);
    const varianceLiters = Number((formData.dipstickLiters - ledgerExpected).toFixed(2));
    const variancePercentage =
      ledgerExpected > 0 ? Number(((varianceLiters / ledgerExpected) * 100).toFixed(2)) : 0;

    let auditVerdict = "ACCEPTABLE_TOLERANCE";
    if (Math.abs(variancePercentage) > 0.5) {
      auditVerdict = "INVESTIGATION_REQUIRED";
    }

    const auditCode = await getNextDipstickAuditCode();

    const result = await prisma.$transaction(async (tx) => {
      const audit = await tx.fuelDipstickReconciliation.create({
        data: {
          auditCode,
          bowserId: formData.bowserId,
          shiftType: formData.shiftType,
          dipstickHeightCm: formData.dipstickHeightCm,
          dipstickLiters: formData.dipstickLiters,
          ledgerExpectedBalance: ledgerExpected,
          varianceLiters,
          variancePercentage,
          flowMeterReading: formData.flowMeterReading,
          auditVerdict,
          inspectorName: formData.inspectorName,
          bowserOperatorName: formData.bowserOperatorName,
          notes: formData.notes || null,
        },
      });

      // Optionally sync bowser balance to physical dipstick if approved
      if (formData.syncBowserBalance) {
        await tx.fuelBowser.update({
          where: { id: formData.bowserId },
          data: {
            currentFuelBalance: formData.dipstickLiters,
            meterCurrentTotalizer: formData.flowMeterReading,
          },
        });
      }

      // Audit Log
      await tx.auditLog.create({
        data: {
          action: "CREATE",
          entity: "FuelDipstickReconciliation",
          entityId: audit.id,
          changes: {
            auditCode,
            bowserCode: bowser.bowserCode,
            dipstickLiters: formData.dipstickLiters,
            ledgerExpected,
            varianceLiters,
            variancePercentage,
            auditVerdict,
          },
        },
      });

      return audit;
    });

    revalidatePath("/equipment/fuel");
    return { success: true, reconciliation: result };
  } catch (error: any) {
    console.error("Error recording dipstick audit:", error);
    return { success: false, error: error.message || "Failed to record dipstick reconciliation." };
  }
}

export async function registerFuelBowser(formData: {
  name: string;
  bowserType: string;
  plateNumber?: string;
  capacityLiters: number;
  initialFuelBalance: number;
  initialMeterTotalizer: number;
  dispenserFlowMeterNo?: string;
  assignedDriver?: string;
  assignedDriverPhone?: string;
  projectId: string;
}) {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "CREATE", "EQP_MANAGE_ASSETS");
    if (!perm.allowed) {
      return { success: false, error: perm.message };
    }

    const project = await prisma.project.findUnique({
      where: { id: formData.projectId },
    });
    if (!project) {
      return { success: false, error: "Project not found." };
    }

    if (formData.projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId || "", formData.projectId, "EQUIPMENT_REQUESTS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message };
      }
    }

    const bowserCode = await getNextBowserCode(project.code);

    const bowser = await prisma.fuelBowser.create({
      data: {
        bowserCode,
        name: formData.name,
        bowserType: formData.bowserType || "MOBILE_BOWSER",
        plateNumber: formData.plateNumber || null,
        capacityLiters: formData.capacityLiters,
        currentFuelBalance: formData.initialFuelBalance,
        meterCurrentTotalizer: formData.initialMeterTotalizer,
        dispenserFlowMeterNo: formData.dispenserFlowMeterNo || null,
        assignedDriver: formData.assignedDriver || null,
        assignedDriverPhone: formData.assignedDriverPhone || null,
        projectId: formData.projectId,
        status: "ACTIVE",
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE",
        entity: "FuelBowser",
        entityId: bowser.id,
        changes: {
          bowserCode,
          name: formData.name,
          capacityLiters: formData.capacityLiters,
          currentFuelBalance: formData.initialFuelBalance,
        },
      },
    });

    revalidatePath("/equipment/fuel");
    return { success: true, bowser };
  } catch (error: any) {
    console.error("Error registering fuel bowser:", error);
    return { success: false, error: error.message || "Failed to register fuel bowser." };
  }
}

export async function updateDispenseLogStatus(formData: {
  logId: string;
  status: string;
  verifiedBy?: string;
  remarks?: string;
}) {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "UPDATE", "EQP_DISPATCH_SITE");
    if (!perm.allowed) {
      return { success: false, error: perm.message };
    }

    const updated = await prisma.fuelDispenseLog.update({
      where: { id: formData.logId },
      data: {
        status: formData.status,
        verifiedBy: formData.verifiedBy || undefined,
        remarks: formData.remarks || undefined,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE",
        entity: "FuelDispenseLog",
        entityId: updated.id,
        changes: {
          voucherNumber: updated.voucherNumber,
          newStatus: formData.status,
          verifiedBy: formData.verifiedBy,
        },
      },
    });

    revalidatePath("/equipment/fuel");
    return { success: true, log: updated };
  } catch (error: any) {
    console.error("Error updating dispense log status:", error);
    return { success: false, error: error.message || "Failed to update dispense log status." };
  }
}

export async function updateFuelDispenseLog(formData: FormData) {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "UPDATE", "EQP_DISPATCH_SITE");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const rawData = Object.fromEntries(formData.entries());
    const validated = UpdateFuelDispenseLogSchema.safeParse(rawData);
    if (!validated.success) {
      return {
        success: false,
        message: validated.error.errors.map((e) => e.message).join(", "),
      };
    }

    const {
      id,
      meterBefore,
      meterAfter,
      quantityLiters,
      unitPriceETB,
      currentSMU,
      previousSMU,
      currentOdometer,
      previousOdometer,
      workActivity,
      siteLocation,
      equipmentOperator,
      dispenserOperator,
      verifiedBy,
      approvedBy,
      status,
      remarks,
    } = validated.data;

    const existing = await prisma.fuelDispenseLog.findUnique({
      where: { id },
      include: { bowser: true },
    });
    if (!existing) {
      return { success: false, message: "Fuel Dispense Voucher not found." };
    }

    // Operating hours calculation
    let operatingHoursDiff: number | null = null;
    let burnRatePerHour: number | null = null;
    if (currentSMU != null && previousSMU != null && currentSMU > previousSMU) {
      operatingHoursDiff = Number((currentSMU - previousSMU).toFixed(2));
      if (operatingHoursDiff > 0) {
        burnRatePerHour = Number((quantityLiters / operatingHoursDiff).toFixed(2));
      }
    }

    // Distance calculation
    let distanceDiffKm: number | null = null;
    let efficiencyKmPerL: number | null = null;
    if (currentOdometer != null && previousOdometer != null && currentOdometer > previousOdometer) {
      distanceDiffKm = currentOdometer - previousOdometer;
      if (quantityLiters > 0) {
        efficiencyKmPerL = Number((distanceDiffKm / quantityLiters).toFixed(2));
      }
    }

    // Benchmark comparison & anomaly detection
    const benchmark = BENCHMARK_RATES[existing.equipmentCategory];
    const benchmarkRate = benchmark ? benchmark.rate : null;
    let anomalyStatus = "NORMAL";

    if (burnRatePerHour && benchmarkRate && benchmark?.unit === "L/hr") {
      if (burnRatePerHour > benchmarkRate * 1.2) {
        anomalyStatus = "HIGH_CONSUMPTION";
      }
    } else if (efficiencyKmPerL && benchmarkRate && benchmark?.unit === "km/L") {
      if (efficiencyKmPerL < benchmarkRate * 0.75) {
        anomalyStatus = "HIGH_CONSUMPTION";
      }
    }

    const unitPrice = unitPriceETB || Number(existing.unitPriceETB) || 96.5;
    const totalValueETB = Number((quantityLiters * unitPrice).toFixed(2));
    const qtyDelta = quantityLiters - Number(existing.quantityLiters);

    const updated = await prisma.$transaction(async (tx) => {
      // If quantity changed, adjust bowser balance
      if (Math.abs(qtyDelta) > 0.001) {
        if (qtyDelta > 0 && Number(existing.bowser.currentFuelBalance) < qtyDelta) {
          throw new Error(`Insufficient bowser balance to increase dispensed fuel by ${qtyDelta} L.`);
        }
        await tx.fuelBowser.update({
          where: { id: existing.bowserId },
          data: {
            currentFuelBalance: {
              decrement: qtyDelta,
            },
          },
        });
      }

      const log = await tx.fuelDispenseLog.update({
        where: { id },
        data: {
          meterBefore,
          meterAfter,
          quantityLiters,
          unitPriceETB: unitPrice,
          totalValueETB,
          currentSMU: currentSMU ?? null,
          previousSMU: previousSMU ?? null,
          currentOdometer: currentOdometer ?? null,
          previousOdometer: previousOdometer ?? null,
          operatingHoursDiff,
          distanceDiffKm,
          burnRatePerHour,
          efficiencyKmPerL,
          anomalyStatus,
          workActivity,
          siteLocation,
          equipmentOperator,
          dispenserOperator,
          verifiedBy: verifiedBy || null,
          approvedBy: approvedBy || null,
          status,
          remarks: remarks || null,
        },
      });

      await tx.auditLog.create({
        data: {
          action: "UPDATE",
          entity: "FuelDispenseLog",
          entityId: log.id,
          changes: {
            voucherNumber: log.voucherNumber,
            quantityLiters,
            oldQuantity: Number(existing.quantityLiters),
            burnRatePerHour,
            anomalyStatus,
            status,
          },
        },
      });

      return log;
    });

    revalidatePath("/equipment/fuel");
    return { success: true, message: `Voucher ${updated.voucherNumber} successfully updated.` };
  } catch (error: any) {
    console.error("Error updating fuel dispense voucher:", error);
    return { success: false, message: error.message || "Failed to update fuel dispense log." };
  }
}

export async function deleteFuelDispenseLog(id: string) {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "DELETE", "EQP_DISPATCH_SITE");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const log = await prisma.fuelDispenseLog.findUnique({
      where: { id },
    });
    if (!log) {
      return { success: false, message: "Fuel Dispense Voucher not found." };
    }

    await prisma.$transaction(async (tx) => {
      // Revert dispensed fuel back into bowser balance
      await tx.fuelBowser.update({
        where: { id: log.bowserId },
        data: {
          currentFuelBalance: {
            increment: Number(log.quantityLiters),
          },
        },
      });

      await tx.fuelDispenseLog.delete({
        where: { id },
      });

      await tx.auditLog.create({
        data: {
          action: "DELETE",
          entity: "FuelDispenseLog",
          entityId: id,
          changes: {
            voucherNumber: log.voucherNumber,
            quantityLiters: Number(log.quantityLiters),
            bowserId: log.bowserId,
            revertedToBowser: true,
          },
        },
      });
    });

    revalidatePath("/equipment/fuel");
    return {
      success: true,
      message: `Voucher ${log.voucherNumber} deleted and ${Number(log.quantityLiters).toLocaleString()} L returned to bowser stock.`,
    };
  } catch (error: any) {
    console.error("Error deleting fuel dispense voucher:", error);
    return { success: false, message: error.message || "Failed to delete fuel dispense voucher." };
  }
}

export async function updateFuelBowser(formData: FormData) {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "UPDATE", "EQP_MANAGE_ASSETS");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const rawData = Object.fromEntries(formData.entries());
    const validated = UpdateFuelBowserSchema.safeParse(rawData);
    if (!validated.success) {
      return {
        success: false,
        message: validated.error.errors.map((e) => e.message).join(", "),
      };
    }

    const {
      id,
      name,
      bowserType,
      plateNumber,
      capacityLiters,
      currentFuelBalance,
      meterCurrentTotalizer,
      dispenserFlowMeterNo,
      assignedDriver,
      assignedDriverPhone,
      status,
      projectId,
    } = validated.data;

    const updated = await prisma.fuelBowser.update({
      where: { id },
      data: {
        name,
        bowserType,
        plateNumber: plateNumber || null,
        capacityLiters,
        currentFuelBalance,
        meterCurrentTotalizer,
        dispenserFlowMeterNo: dispenserFlowMeterNo || null,
        assignedDriver: assignedDriver || null,
        assignedDriverPhone: assignedDriverPhone || null,
        status,
        projectId: projectId || undefined,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE",
        entity: "FuelBowser",
        entityId: updated.id,
        changes: {
          bowserCode: updated.bowserCode,
          name,
          status,
          currentFuelBalance,
        },
      },
    });

    revalidatePath("/equipment/fuel");
    return { success: true, message: `Fuel Bowser ${updated.bowserCode} successfully updated.` };
  } catch (error: any) {
    console.error("Error updating fuel bowser:", error);
    return { success: false, message: error.message || "Failed to update fuel bowser." };
  }
}

export async function deleteFuelBowser(id: string) {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "DELETE", "EQP_MANAGE_ASSETS");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const bowser = await prisma.fuelBowser.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            dispenseLogs: true,
            intakes: true,
          },
        },
      },
    });
    if (!bowser) {
      return { success: false, message: "Fuel Bowser not found." };
    }

    if (bowser._count.dispenseLogs > 0 || bowser._count.intakes > 0) {
      return {
        success: false,
        message: `Cannot delete bowser ${bowser.bowserCode} because it has ${bowser._count.dispenseLogs} dispense logs and ${bowser._count.intakes} intake records. Decommission it instead.`,
      };
    }

    await prisma.fuelBowser.delete({
      where: { id },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE",
        entity: "FuelBowser",
        entityId: id,
        changes: {
          bowserCode: bowser.bowserCode,
          name: bowser.name,
        },
      },
    });

    revalidatePath("/equipment/fuel");
    return { success: true, message: `Fuel Bowser ${bowser.bowserCode} deleted successfully.` };
  } catch (error: any) {
    console.error("Error deleting fuel bowser:", error);
    return { success: false, message: error.message || "Failed to delete fuel bowser." };
  }
}

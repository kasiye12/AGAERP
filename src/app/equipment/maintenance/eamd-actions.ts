"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireModulePermission } from "@/lib/permissions";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import {
  validateFormData,
  CreateBreakdownReportSchema,
  UpdateBreakdownStatusSchema,
  RecordSparePartExpenseSchema,
  CreateMaintenanceRequisitionSchema,
  CreateExternalRepairOrderSchema,
  WorkshopToolControlSchema,
  ReturnWorkshopToolSchema,
  CreateCannibalizationRequestSchema,
  CreatePMScheduleEntrySchema,
} from "@/lib/validation";

/**
 * OF/AGA/EAMD/030: Log Equipment Breakdown Report
 */
export async function logBreakdownReport(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "CREATE", "EQP_WORKSHOP_MAINTENANCE");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const vResult = validateFormData(CreateBreakdownReportSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const {
      category,
      equipmentType,
      plateNo,
      downDate: downDateStr,
      reasonOfDown,
      actionTaken,
      location,
      repairStatus,
      finishedDate: finishedDateStr,
      remarks,
      equipmentId: providedEquipmentId,
    } = vResult.data;

    const downDate = new Date(downDateStr);
    const finishedDate = finishedDateStr ? new Date(finishedDateStr) : null;

    let linkedEquipmentId = providedEquipmentId || null;
    if (!linkedEquipmentId) {
      const eq = await prisma.equipment.findFirst({
        where: {
          OR: [
            { plateNumber: { equals: plateNo.trim(), mode: "insensitive" } },
            { equipmentCode: { equals: plateNo.trim(), mode: "insensitive" } },
          ],
        },
      });
      if (eq) {
        linkedEquipmentId = eq.id;
      }
    }

    const record = await prisma.$transaction(async (tx) => {
      const created = await tx.equipmentBreakdownReport.create({
        data: {
          reportNo: "OF/AGA/EAMD/030",
          category,
          equipmentType,
          plateNo: plateNo.trim(),
          downDate,
          downDateStr,
          reasonOfDown,
          actionTaken: actionTaken || "DOWN",
          location,
          repairStatus,
          finishedDate,
          remarks,
          equipmentId: linkedEquipmentId,
        },
      });

      // Update equipment status if linked and status is still DOWN
      if (linkedEquipmentId && repairStatus !== "REPAIRED") {
        await tx.equipment.update({
          where: { id: linkedEquipmentId },
          data: { status: "MAINTENANCE" },
        });
      }

      await tx.auditLog.create({
        data: {
          action: "LOG_EQUIPMENT_BREAKDOWN",
          entity: "EquipmentBreakdownReport",
          entityId: created.id,
          changes: {
            reportNo: "OF/AGA/EAMD/030",
            plateNo,
            equipmentType,
            category,
            reasonOfDown,
            location,
          },
        },
      });

      return created;
    });

    revalidatePath("/equipment/maintenance");
    revalidatePath("/equipment");
    return { success: true, message: `Breakdown for ${plateNo} (${equipmentType}) recorded successfully.` };
  } catch (error: any) {
    console.error("Error logging breakdown report:", error);
    return { success: false, message: error.message || "Failed to log breakdown report." };
  }
}

/**
 * OF/AGA/EAMD/030: Update Breakdown / Repair Status
 */
export async function resolveBreakdownStatus(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "UPDATE", "EQP_WORKSHOP_MAINTENANCE");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const vResult = validateFormData(UpdateBreakdownStatusSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const { id, repairStatus, actionTaken, finishedDate: finishedDateStr, remarks } = vResult.data;

    const existing = await prisma.equipmentBreakdownReport.findUnique({
      where: { id },
    });
    if (!existing) {
      return { success: false, message: "Breakdown report not found." };
    }

    const finishedDate = finishedDateStr ? new Date(finishedDateStr) : repairStatus === "REPAIRED" ? new Date() : null;

    await prisma.$transaction(async (tx) => {
      await tx.equipmentBreakdownReport.update({
        where: { id },
        data: {
          repairStatus,
          actionTaken: actionTaken || (repairStatus === "REPAIRED" ? "REPAIRED & OPERATIONAL" : existing.actionTaken),
          finishedDate,
          remarks: remarks || existing.remarks,
        },
      });

      // If repaired and linked to equipment, restore status to AVAILABLE
      if (repairStatus === "REPAIRED" && existing.equipmentId) {
        await tx.equipment.update({
          where: { id: existing.equipmentId },
          data: { status: "AVAILABLE" },
        });
      }

      await tx.auditLog.create({
        data: {
          action: "UPDATE_BREAKDOWN_STATUS",
          entity: "EquipmentBreakdownReport",
          entityId: id,
          changes: {
            plateNo: existing.plateNo,
            oldStatus: existing.repairStatus,
            newStatus: repairStatus,
            finishedDate: finishedDate?.toISOString(),
          },
        },
      });
    });

    revalidatePath("/equipment/maintenance");
    revalidatePath("/equipment");
    return { success: true, message: `Breakdown status updated to ${repairStatus}.` };
  } catch (error: any) {
    console.error("Error updating breakdown status:", error);
    return { success: false, message: error.message || "Failed to update breakdown status." };
  }
}

/**
 * Daily Report 2016: Record Spare Part / Maintenance Expense
 */
export async function logSparePartExpense(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "WRITE", "EQP_WORKSHOP_MAINTENANCE");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const vResult = validateFormData(RecordSparePartExpenseSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const {
      equipmentType,
      equipmentPlate,
      sparePartName,
      poNo,
      unit,
      quantity,
      unitCost,
      totalCostWithVat: customTotal,
      supplier,
      expenseDate: expenseDateStr,
      equipmentId: providedEquipmentId,
    } = vResult.data;

    const expenseDate = new Date(expenseDateStr);

    // Compute 15% VAT if not custom specified
    const calculatedTotal = customTotal || Math.round(quantity * unitCost * 1.15 * 100) / 100;

    let linkedEquipmentId = providedEquipmentId || null;
    if (!linkedEquipmentId) {
      const eq = await prisma.equipment.findFirst({
        where: {
          OR: [
            { plateNumber: { equals: equipmentPlate.trim(), mode: "insensitive" } },
            { equipmentCode: { equals: equipmentPlate.trim(), mode: "insensitive" } },
          ],
        },
      });
      if (eq) {
        linkedEquipmentId = eq.id;
      }
    }

    const expense = await prisma.sparePartDailyExpense.create({
      data: {
        reportName: "Daily Report 2016",
        equipmentType,
        equipmentPlate: equipmentPlate.trim(),
        sparePartName,
        poNo: poNo?.trim() || null,
        unit: unit || "PCS",
        quantity,
        unitCost,
        totalCostWithVat: calculatedTotal,
        supplier: supplier.trim(),
        expenseDate,
        expenseDateEth: formatEthiopianDate(expenseDate, "short"),
        equipmentId: linkedEquipmentId,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "RECORD_SPARE_PART_EXPENSE",
        entity: "SparePartDailyExpense",
        entityId: expense.id,
        changes: {
          equipmentPlate,
          sparePartName,
          poNo,
          totalCostWithVat: calculatedTotal,
          supplier,
        },
      },
    });

    revalidatePath("/equipment/maintenance");
    return { success: true, message: `Spare part expense for ${equipmentPlate} recorded (ETB ${calculatedTotal}).` };
  } catch (error: any) {
    console.error("Error recording spare part expense:", error);
    return { success: false, message: error.message || "Failed to record spare part expense." };
  }
}

/**
 * OF/AGA/EAMD/018: Create Maintenance Requisition Form
 */
export async function createMaintenanceRequisition(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "CREATE", "EQP_WORKSHOP_MAINTENANCE");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const vResult = validateFormData(CreateMaintenanceRequisitionSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const {
      workOrderNo: customWorkOrderNo,
      recipient,
      equipmentType,
      plateOrCode,
      meterReading,
      requiredMaintenance,
      driverOrOperatorName,
      verifiedByName,
      approvedByName,
      dateIn: dateInStr,
      dateOut: dateOutStr,
      maintenancePerformed,
      sparePartsReplaced,
      additionalRemarks,
      mechanicName,
      handoverToName,
      status,
    } = vResult.data;

    let workOrderNo = customWorkOrderNo;
    if (!workOrderNo) {
      const year = new Date().getFullYear();
      const count = await prisma.maintenanceRequisition.count();
      workOrderNo = `MR-${year}-${String(count + 1).padStart(4, "0")}`;
    }

    const dateIn = dateInStr ? new Date(dateInStr) : new Date();
    const dateOut = dateOutStr ? new Date(dateOutStr) : null;

    const eq = await prisma.equipment.findFirst({
      where: {
        OR: [
          { plateNumber: { equals: plateOrCode.trim(), mode: "insensitive" } },
          { equipmentCode: { equals: plateOrCode.trim(), mode: "insensitive" } },
        ],
      },
    });

    const req = await prisma.maintenanceRequisition.create({
      data: {
        formDocNo: "OF/AGA/EAMD/018",
        issueNo: 1,
        workOrderNo,
        requisitionDate: new Date(),
        requisitionDateEth: formatEthiopianDate(new Date(), "short"),
        recipient,
        equipmentType,
        plateOrCode: plateOrCode.trim(),
        meterReading: meterReading || 0,
        requiredMaintenance,
        driverOrOperatorName,
        verifiedByName,
        approvedByName,
        dateIn,
        dateOut,
        maintenancePerformed,
        sparePartsReplaced,
        additionalRemarks,
        mechanicName,
        handoverToName,
        status,
        equipmentId: eq?.id || null,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE_MAINTENANCE_REQUISITION",
        entity: "MaintenanceRequisition",
        entityId: req.id,
        changes: {
          workOrderNo,
          plateOrCode,
          equipmentType,
        },
      },
    });

    revalidatePath("/equipment/maintenance");
    return { success: true, message: `Maintenance Requisition ${workOrderNo} submitted successfully.` };
  } catch (error: any) {
    console.error("Error creating maintenance requisition:", error);
    return { success: false, message: error.message || "Failed to create maintenance requisition." };
  }
}

/**
 * OF/AGA/EAMD/022: Create External Repair Order
 */
export async function createExternalRepairOrder(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "CREATE", "EQP_WORKSHOP_MAINTENANCE");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const vResult = validateFormData(CreateExternalRepairOrderSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const {
      orderNo: customOrderNo,
      recipient,
      makeAndModel,
      engineNo,
      chassisNo,
      plateNo,
      maintenanceScope,
      outsourceGarageName,
      requestedBy,
      approvedBy,
      inspectedBy,
      authorizedBy,
      estimatedCost,
    } = vResult.data;

    let orderNo = customOrderNo;
    if (!orderNo) {
      const year = new Date().getFullYear();
      const count = await prisma.externalRepairOrder.count();
      orderNo = `ERO-${year}-${String(count + 1).padStart(4, "0")}`;
    }

    const eq = await prisma.equipment.findFirst({
      where: {
        OR: [
          { plateNumber: { equals: plateNo.trim(), mode: "insensitive" } },
          { equipmentCode: { equals: plateNo.trim(), mode: "insensitive" } },
        ],
      },
    });

    const order = await prisma.externalRepairOrder.create({
      data: {
        formDocNo: "OF/AGA/EAMD/022",
        issueNo: 1,
        orderNo,
        orderDate: new Date(),
        orderDateEth: formatEthiopianDate(new Date(), "short"),
        recipient,
        makeAndModel,
        engineNo,
        chassisNo,
        plateNo: plateNo.trim(),
        maintenanceScope,
        outsourceGarageName,
        requestedBy,
        approvedBy,
        inspectedBy,
        authorizedBy,
        estimatedCost: estimatedCost || 0,
        status: "ISSUED",
        equipmentId: eq?.id || null,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE_EXTERNAL_REPAIR_ORDER",
        entity: "ExternalRepairOrder",
        entityId: order.id,
        changes: {
          orderNo,
          plateNo,
          outsourceGarageName,
          estimatedCost,
        },
      },
    });

    revalidatePath("/equipment/maintenance");
    return { success: true, message: `External Repair Order ${orderNo} issued to ${outsourceGarageName || "garage"}.` };
  } catch (error: any) {
    console.error("Error creating external repair order:", error);
    return { success: false, message: error.message || "Failed to create external repair order." };
  }
}

/**
 * OF/AGA/EAMD/025: Workshop Tool Checkout
 */
export async function checkoutWorkshopTool(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "WRITE", "EQP_WORKSHOP_MAINTENANCE");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const vResult = validateFormData(WorkshopToolControlSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const {
      assignedWorkstation,
      toolType,
      toolCode,
      recipientEmployee,
      borrowedDate: borrowedDateStr,
      inspectionRemarks,
    } = vResult.data;

    const borrowedDate = borrowedDateStr ? new Date(borrowedDateStr) : new Date();

    const tool = await prisma.workshopToolControl.create({
      data: {
        formDocNo: "OF/AGA/EAMD/025",
        issueNo: 1,
        assignedWorkstation,
        toolType,
        toolCode,
        recipientEmployee,
        borrowedDate,
        inspectionRemarks,
        status: "BORROWED",
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CHECKOUT_WORKSHOP_TOOL",
        entity: "WorkshopToolControl",
        entityId: tool.id,
        changes: {
          toolType,
          recipientEmployee,
          assignedWorkstation,
        },
      },
    });

    revalidatePath("/equipment/maintenance");
    return { success: true, message: `Tool "${toolType}" issued to ${recipientEmployee}.` };
  } catch (error: any) {
    console.error("Error checking out workshop tool:", error);
    return { success: false, message: error.message || "Failed to checkout tool." };
  }
}

/**
 * OF/AGA/EAMD/025: Return Workshop Tool
 */
export async function returnWorkshopTool(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "WRITE", "EQP_WORKSHOP_MAINTENANCE");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const vResult = validateFormData(ReturnWorkshopToolSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const { id, returnedDate: returnedDateStr, inspectionRemarks, status } = vResult.data;
    const returnedDate = returnedDateStr ? new Date(returnedDateStr) : new Date();

    await prisma.workshopToolControl.update({
      where: { id },
      data: {
        returnedDate,
        inspectionRemarks,
        status,
      },
    });

    revalidatePath("/equipment/maintenance");
    return { success: true, message: "Tool successfully checked back in." };
  } catch (error: any) {
    console.error("Error returning tool:", error);
    return { success: false, message: error.message || "Failed to return tool." };
  }
}

/**
 * OF/AGA/EAMD/027: Create Cannibalization Request Form
 */
export async function createCannibalizationRequest(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "CREATE", "EQP_WORKSHOP_MAINTENANCE");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const vResult = validateFormData(CreateCannibalizationRequestSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const {
      requestNo: customRequestNo,
      requestDate: requestDateStr,
      fromEquipmentType,
      fromEquipmentMake,
      fromModel,
      fromPlateNo,
      fromAssignedSite,
      fromEquipmentStatus,
      toEquipmentType,
      toEquipmentMake,
      toModel,
      toPlateNo,
      toAssignedSite,
      toEquipmentStatus,
      partsListJson,
      reasonOfCannibalization,
      requestedByName,
      approvedByName,
      authorizationComment,
    } = vResult.data;

    let requestNo = customRequestNo;
    if (!requestNo) {
      const year = new Date().getFullYear();
      const count = await prisma.cannibalizationRecord.count();
      requestNo = `PQEQ/${year.toString().slice(-2)}/${String(count + 1).padStart(5, "0")}`;
    }

    const requestDate = requestDateStr ? new Date(requestDateStr) : new Date();

    const record = await prisma.cannibalizationRecord.create({
      data: {
        formDocNo: "OF/AGA/EAMD/027",
        issueNo: 1,
        requestNo,
        requestDate,
        requestDateEth: formatEthiopianDate(requestDate, "short"),
        fromEquipmentType,
        fromEquipmentMake,
        fromModel,
        fromPlateNo: fromPlateNo.trim(),
        fromAssignedSite,
        fromEquipmentStatus,
        toEquipmentType,
        toEquipmentMake,
        toModel,
        toPlateNo: toPlateNo.trim(),
        toAssignedSite,
        toEquipmentStatus,
        partsListJson,
        reasonOfCannibalization,
        requestedByName,
        approvedByName,
        authorizationComment,
        status: "APPROVED",
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "RECORD_CANNIBALIZATION_REQUEST",
        entity: "CannibalizationRecord",
        entityId: record.id,
        changes: {
          requestNo,
          fromPlateNo,
          toPlateNo,
          reasonOfCannibalization,
        },
      },
    });

    revalidatePath("/equipment/maintenance");
    return { success: true, message: `Cannibalization request ${requestNo} from ${fromPlateNo} to ${toPlateNo} approved.` };
  } catch (error: any) {
    console.error("Error recording cannibalization request:", error);
    return { success: false, message: error.message || "Failed to record cannibalization request." };
  }
}

/**
 * OF/AGA/EAMD/074: Create Preventive Maintenance Schedule Entry
 */
export async function createPMScheduleEntry(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "CREATE", "EQP_WORKSHOP_MAINTENANCE");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const vResult = validateFormData(CreatePMScheduleEntrySchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const {
      scheduleCategory,
      equipmentType,
      make,
      model,
      plateOrSerialNo,
      serialNo,
      location,
      lastServiceReading,
      lastServiceDate: lastServiceDateStr,
      lastServiceType,
      nextServiceReading,
      nextServiceType,
      currentReading,
      currentReadingDate: currentReadingDateStr,
      remarks,
    } = vResult.data;

    const count = await prisma.preventiveMaintenanceSchedule.count({
      where: { scheduleCategory: scheduleCategory || "EARTH_MOVING_MACHINE" },
    });

    const nextReading = nextServiceReading || 0;
    const currReading = currentReading || 0;
    const remaining = nextReading - currReading;

    let serviceStatus = "ON_SCHEDULE";
    if (remaining <= 0) {
      serviceStatus = "OVERDUE";
    } else if (remaining <= 100) {
      serviceStatus = "DUE_SOON";
    }

    const entry = await prisma.preventiveMaintenanceSchedule.create({
      data: {
        formDocNo: "OF/AGA/EAMD/074",
        issueNo: 1,
        scheduleCategory: scheduleCategory || "EARTH_MOVING_MACHINE",
        itemNo: count + 1,
        equipmentType,
        make,
        model,
        plateOrSerialNo: plateOrSerialNo.trim(),
        serialNo,
        location,
        lastServiceReading: lastServiceReading || 0,
        lastServiceDate: lastServiceDateStr ? new Date(lastServiceDateStr) : null,
        lastServiceType,
        nextServiceReading: nextReading,
        nextServiceType,
        currentReading: currReading,
        currentReadingDate: currentReadingDateStr ? new Date(currentReadingDateStr) : new Date(),
        remainingReading: remaining,
        serviceStatus,
        remarks,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE_PM_SCHEDULE_ENTRY",
        entity: "PreventiveMaintenanceSchedule",
        entityId: entry.id,
        changes: {
          plateOrSerialNo,
          equipmentType,
          serviceStatus,
          remainingReading: remaining,
        },
      },
    });

    revalidatePath("/equipment/maintenance");
    return { success: true, message: `Preventive Maintenance schedule entry for ${plateOrSerialNo} created.` };
  } catch (error: any) {
    console.error("Error creating PM schedule entry:", error);
    return { success: false, message: error.message || "Failed to create PM schedule entry." };
  }
}

/**
 * OF/AGA/EAMD/018: Update Maintenance Requisition status, performed work, or spare parts
 */
export async function updateMaintenanceRequisitionStatus(params: {
  id: string;
  status: string;
  maintenancePerformed?: string;
  sparePartsReplaced?: string;
  mechanicName?: string;
  handoverToName?: string;
}): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "UPDATE", "EQP_WORKSHOP_MAINTENANCE");
    if (!perm.allowed) return { success: false, message: perm.message };

    const existing = await prisma.maintenanceRequisition.findUnique({ where: { id: params.id } });
    if (!existing) return { success: false, message: "Maintenance requisition not found." };

    const isCompleted = params.status === "COMPLETED";
    await prisma.$transaction(async (tx) => {
      await tx.maintenanceRequisition.update({
        where: { id: params.id },
        data: {
          status: params.status,
          ...(params.maintenancePerformed !== undefined && { maintenancePerformed: params.maintenancePerformed }),
          ...(params.sparePartsReplaced !== undefined && { sparePartsReplaced: params.sparePartsReplaced }),
          ...(params.mechanicName !== undefined && { mechanicName: params.mechanicName }),
          ...(params.handoverToName !== undefined && { handoverToName: params.handoverToName }),
          dateOut: isCompleted && !existing.dateOut ? new Date() : existing.dateOut,
        },
      });
      if (isCompleted && existing.equipmentId) {
        await tx.equipment.update({
          where: { id: existing.equipmentId },
          data: { status: "AVAILABLE" },
        });
      }
    });

    await prisma.auditLog.create({
      data: {
        userId: perm.userId || null,
        action: "UPDATE_MAINTENANCE_REQUISITION",
        entity: "MaintenanceRequisition",
        entityId: params.id,
        changes: { workOrderNo: existing.workOrderNo, status: params.status },
      },
    });

    revalidatePath("/equipment/maintenance");
    revalidatePath("/equipment/maintenance/reports/of-018");
    revalidatePath("/equipment");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to update requisition." };
  }
}

export async function deleteMaintenanceRequisition(id: string): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "DELETE", "EQP_WORKSHOP_MAINTENANCE");
    if (!perm.allowed) return { success: false, message: perm.message };

    await prisma.maintenanceRequisition.delete({ where: { id } });
    revalidatePath("/equipment/maintenance");
    revalidatePath("/equipment/maintenance/reports/of-018");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to delete requisition." };
  }
}

export async function updateExternalRepairOrderStatus(params: {
  id: string;
  status: string;
  actualCost?: number;
}): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "UPDATE", "EQP_WORKSHOP_MAINTENANCE");
    if (!perm.allowed) return { success: false, message: perm.message };

    const existing = await prisma.externalRepairOrder.findUnique({ where: { id: params.id } });
    if (!existing) return { success: false, message: "External repair order not found." };

    await prisma.$transaction(async (tx) => {
      await tx.externalRepairOrder.update({
        where: { id: params.id },
        data: {
          status: params.status,
          ...(params.actualCost !== undefined && { actualCost: params.actualCost }),
        },
      });
      if (params.status === "COMPLETED" && existing.equipmentId) {
        await tx.equipment.update({
          where: { id: existing.equipmentId },
          data: { status: "AVAILABLE" },
        });
      }
    });

    revalidatePath("/equipment/maintenance");
    revalidatePath("/equipment/maintenance/reports/of-022");
    revalidatePath("/equipment");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to update external repair order." };
  }
}

export async function deleteExternalRepairOrder(id: string): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "DELETE", "EQP_WORKSHOP_MAINTENANCE");
    if (!perm.allowed) return { success: false, message: perm.message };

    await prisma.externalRepairOrder.delete({ where: { id } });
    revalidatePath("/equipment/maintenance");
    revalidatePath("/equipment/maintenance/reports/of-022");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to delete external repair order." };
  }
}

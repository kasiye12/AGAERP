"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

// 1. Log Daily Equipment Telemetry / Shift Activity Register
export async function logEquipmentShiftTelemetry(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const equipmentId = formData.get("equipmentId") as string;
    const projectId = (formData.get("projectId") as string) || null;
    const logDateStr = formData.get("logDate") as string;
    const shiftType = (formData.get("shiftType") as string) || "DAY";
    const workingStation = (formData.get("workingStation") as string) || null;
    const operatorName = (formData.get("operatorName") as string) || "Staff Operator";
    const operatorId = (formData.get("operatorId") as string) || null;
    const activityDesc = (formData.get("activityDesc") as string) || "Earthwork Operations";

    const openingSmu = parseFloat((formData.get("openingSmu") as string) || "0");
    const closingSmu = parseFloat((formData.get("closingSmu") as string) || "0");
    const totalHours = Math.max(0, closingSmu - openingSmu);

    const workingHours = parseFloat((formData.get("workingHours") as string) || totalHours.toString());
    const idleHours = parseFloat((formData.get("idleHours") as string) || "0");
    const idleReason = (formData.get("idleReason") as string) || null;

    const breakdownHours = parseFloat((formData.get("breakdownHours") as string) || "0");
    const breakdownReason = (formData.get("breakdownReason") as string) || null;

    const engineHrStart = formData.get("engineHrStart") ? parseFloat(formData.get("engineHrStart") as string) : null;
    const engineHrEnd = formData.get("engineHrEnd") ? parseFloat(formData.get("engineHrEnd") as string) : null;

    const forceMajeureHours = parseFloat((formData.get("forceMajeureHours") as string) || "0");
    const forceMajeureReason = (formData.get("forceMajeureReason") as string) || null;
    const typeOfWork = (formData.get("typeOfWork") as string) || null;

    const fuelCouponNo = (formData.get("fuelCouponNo") as string) || null;
    const fuelLiters = parseFloat((formData.get("fuelLiters") as string) || "0");
    const dispenserRef = (formData.get("dispenserRef") as string) || null;
    const fuelBurnRate = workingHours > 0 && fuelLiters > 0 ? fuelLiters / workingHours : null;

    const tripsCount = parseInt((formData.get("tripsCount") as string) || "0", 10);
    const hauledDistanceKm = formData.get("hauledDistanceKm") ? parseFloat(formData.get("hauledDistanceKm") as string) : null;
    const remarks = (formData.get("remarks") as string) || null;

    if (!equipmentId) {
      return { success: false, message: "Equipment asset selection is required." };
    }

    const logDate = logDateStr ? new Date(logDateStr) : new Date();

    await prisma.equipmentShiftLog.create({
      data: {
        equipmentId,
        projectId,
        logDate,
        shiftType,
        workingStation,
        operatorName,
        operatorId,
        activityDesc,
        openingSmu,
        closingSmu,
        totalHours,
        workingHours,
        idleHours,
        idleReason,
        breakdownHours,
        breakdownReason,
        engineHrStart,
        engineHrEnd,
        forceMajeureHours,
        forceMajeureReason,
        typeOfWork,
        fuelCouponNo,
        fuelLiters,
        dispenserRef,
        fuelBurnRate,
        tripsCount,
        hauledDistanceKm,
        remarks,
        status: "APPROVED",
      },
    });

    revalidatePath("/equipment/reports");
    revalidatePath("/equipment/deployment");
    return { success: true, message: "Daily shift & telemetry log registered successfully." };
  } catch (err: any) {
    console.error("Error logging shift telemetry:", err);
    return { success: false, message: err.message || "Failed to record shift log." };
  }
}

// 2. Generate Work Order (Sequential Job Card)
export async function createMaintenanceWorkOrder(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const equipmentId = (formData.get("equipmentId") as string) || null;
    const vehicleId = (formData.get("vehicleId") as string) || null;
    const complaint = (formData.get("complaint") as string) || "Preventive Service / Repair";
    const serviceType = (formData.get("serviceType") as string) || "REGULAR";
    const mechanicName = (formData.get("mechanicName") as string) || "Chief Workshop Technician";
    const laborCost = parseFloat((formData.get("laborCost") as string) || "0");
    const partsCost = parseFloat((formData.get("partsCost") as string) || "0");
    const outsourcedCost = parseFloat((formData.get("outsourcedCost") as string) || "0");
    const totalCost = laborCost + partsCost + outsourcedCost;
    const paymentMethod = (formData.get("paymentMethod") as string) || "DIRECT_STORE";
    const status = (formData.get("status") as string) || "OPEN";

    // Auto-generate sequential job number
    const year = new Date().getFullYear();
    const count = await prisma.jobCard.count();
    const jobNumber = `WO-${year}-${String(count + 1).padStart(4, "0")}`;

    await prisma.jobCard.create({
      data: {
        jobNumber,
        equipmentId,
        vehicleId,
        complaint,
        serviceType,
        mechanicName,
        laborCost,
        partsCost,
        outsourcedCost,
        totalCost,
        paymentMethod,
        paymentStatus: totalCost > 0 ? "PENDING" : "PAID",
        status,
        completionDate: status === "CLOSED" || status === "COMPLETED" ? new Date() : null,
      },
    });

    revalidatePath("/equipment/reports");
    revalidatePath("/equipment/maintenance");
    return { success: true, message: `Work Order ${jobNumber} generated successfully.` };
  } catch (err: any) {
    console.error("Error creating work order:", err);
    return { success: false, message: err.message || "Failed to generate work order." };
  }
}

// 3. Update / Close Work Order
export async function updateMaintenanceWorkOrder(id: string, formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const status = (formData.get("status") as string) || "CLOSED";
    const laborCost = parseFloat((formData.get("laborCost") as string) || "0");
    const partsCost = parseFloat((formData.get("partsCost") as string) || "0");
    const outsourcedCost = parseFloat((formData.get("outsourcedCost") as string) || "0");
    const totalCost = laborCost + partsCost + outsourcedCost;
    const paymentStatus = (formData.get("paymentStatus") as string) || "APPROVED";
    const mechanicName = (formData.get("mechanicName") as string) || null;

    await prisma.jobCard.update({
      where: { id },
      data: {
        status,
        laborCost,
        partsCost,
        outsourcedCost,
        totalCost,
        paymentStatus,
        mechanicName: mechanicName || undefined,
        completionDate: status === "CLOSED" || status === "COMPLETED" ? new Date() : null,
      },
    });

    revalidatePath("/equipment/reports");
    revalidatePath("/equipment/maintenance");
    return { success: true, message: "Work Order updated successfully." };
  } catch (err: any) {
    console.error("Error updating work order:", err);
    return { success: false, message: err.message || "Failed to update work order." };
  }
}

// 4. Log Equipment Accident & Insurance Claim
export async function logEquipmentAccident(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const equipmentId = (formData.get("equipmentId") as string) || null;
    const vehicleId = (formData.get("vehicleId") as string) || null;
    const projectId = (formData.get("projectId") as string) || null;
    const plateOrCode = (formData.get("plateOrCode") as string) || "UNKNOWN";
    const equipmentType = (formData.get("equipmentType") as string) || "Heavy Equipment";
    const driverOperatorName = (formData.get("driverOperatorName") as string) || "Operator";
    const location = (formData.get("location") as string) || "Site Location";
    const accidentDateStr = formData.get("accidentDate") as string;
    const accidentTime = (formData.get("accidentTime") as string) || null;
    const description = (formData.get("description") as string) || "Accident incident on work site.";
    const damageSeverity = (formData.get("damageSeverity") as string) || "MINOR";
    const policeReportNo = (formData.get("policeReportNo") as string) || null;
    const policeStation = (formData.get("policeStation") as string) || null;
    const insuranceClaimNo = (formData.get("insuranceClaimNo") as string) || null;
    const insuranceCompany = (formData.get("insuranceCompany") as string) || "Ethiopian Insurance Corporation (EIC)";
    const estimatedRepairCost = parseFloat((formData.get("estimatedRepairCost") as string) || "0");
    const investigatedBy = (formData.get("investigatedBy") as string) || "Safety Officer";
    const remarks = (formData.get("remarks") as string) || null;

    const count = await prisma.equipmentAccident.count();
    const year = new Date().getFullYear();
    const accidentNo = `ACC-${year}-${String(count + 1).padStart(4, "0")}`;

    await prisma.equipmentAccident.create({
      data: {
        accidentNo,
        equipmentId,
        vehicleId,
        projectId,
        plateOrCode,
        equipmentType,
        driverOperatorName,
        location,
        accidentDate: accidentDateStr ? new Date(accidentDateStr) : new Date(),
        accidentTime,
        description,
        damageSeverity,
        policeReportNo,
        policeStation,
        insuranceClaimNo,
        insuranceCompany,
        insuranceStatus: insuranceClaimNo ? "CLAIM_FILED" : "UNDER_INVESTIGATION",
        estimatedRepairCost,
        investigatedBy,
        remarks,
        status: "REPORTED",
      },
    });

    revalidatePath("/equipment/reports");
    return { success: true, message: `Accident report ${accidentNo} registered.` };
  } catch (err: any) {
    console.error("Error logging accident:", err);
    return { success: false, message: err.message || "Failed to record accident." };
  }
}

// 5. Update Equipment Accident Status & Insurance Settlement
export async function updateEquipmentAccident(id: string, formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const insuranceStatus = (formData.get("insuranceStatus") as string) || "APPROVED";
    const actualRepairCost = parseFloat((formData.get("actualRepairCost") as string) || "0");
    const insuranceSettlement = parseFloat((formData.get("insuranceSettlement") as string) || "0");
    const status = (formData.get("status") as string) || "RESOLVED";
    const remarks = (formData.get("remarks") as string) || null;

    await prisma.equipmentAccident.update({
      where: { id },
      data: {
        insuranceStatus,
        actualRepairCost,
        insuranceSettlement,
        status,
        remarks: remarks || undefined,
      },
    });

    revalidatePath("/equipment/reports");
    return { success: true, message: "Accident & insurance record updated." };
  } catch (err: any) {
    console.error("Error updating accident:", err);
    return { success: false, message: err.message || "Failed to update accident record." };
  }
}

// 6. Log Tire Utilization & Carcass Follow-up
export async function logEquipmentTire(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const equipmentId = (formData.get("equipmentId") as string) || null;
    const vehicleId = (formData.get("vehicleId") as string) || null;
    const plateOrCode = (formData.get("plateOrCode") as string) || "UNKNOWN";
    const equipmentType = (formData.get("equipmentType") as string) || "Dump Truck";
    const tireBrand = (formData.get("tireBrand") as string) || "Michelin";
    const tireSize = (formData.get("tireSize") as string) || "315/80R22.5";
    const serialNumber = (formData.get("serialNumber") as string) || null;
    const wheelPosition = (formData.get("wheelPosition") as string) || "FL";
    const installedHoursKm = parseFloat((formData.get("installedHoursKm") as string) || "0");
    const cost = parseFloat((formData.get("cost") as string) || "0");
    const remarks = (formData.get("remarks") as string) || null;

    const count = await prisma.equipmentTireLog.count();
    const year = new Date().getFullYear();
    const recordNo = `TIRE-${year}-${String(count + 1).padStart(4, "0")}`;

    await prisma.equipmentTireLog.create({
      data: {
        recordNo,
        equipmentId,
        vehicleId,
        plateOrCode,
        equipmentType,
        tireBrand,
        tireSize,
        serialNumber,
        wheelPosition,
        installedHoursKm,
        cost,
        disposition: "IN_USE",
        status: "ACTIVE",
        remarks,
      },
    });

    revalidatePath("/equipment/reports");
    return { success: true, message: `Tire record ${recordNo} logged.` };
  } catch (err: any) {
    console.error("Error logging tire:", err);
    return { success: false, message: err.message || "Failed to log tire record." };
  }
}

// 7. Update Tire Removal & Disposition
export async function updateEquipmentTire(id: string, formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const removedHoursKm = parseFloat((formData.get("removedHoursKm") as string) || "0");
    const removalReason = (formData.get("removalReason") as string) || "NORMAL_WEAR";
    const disposition = (formData.get("disposition") as string) || "RETREADABLE";
    const status = (formData.get("status") as string) || "REMOVED";

    const current = await prisma.equipmentTireLog.findUnique({ where: { id } });
    const installed = current?.installedHoursKm ? Number(current.installedHoursKm) : 0;
    const totalService = Math.max(0, removedHoursKm - installed);

    await prisma.equipmentTireLog.update({
      where: { id },
      data: {
        removedDate: new Date(),
        removedHoursKm,
        totalServiceHoursKm: totalService,
        removalReason,
        disposition,
        status,
      },
    });

    revalidatePath("/equipment/reports");
    return { success: true, message: "Tire removal and disposition updated." };
  } catch (err: any) {
    console.error("Error updating tire:", err);
    return { success: false, message: err.message || "Failed to update tire record." };
  }
}

// 8. Log Rental Auxiliary Equipment
export async function logAuxiliaryRental(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const equipmentName = (formData.get("equipmentName") as string) || "Rental Generator / Compressor";
    const equipmentType = (formData.get("equipmentType") as string) || "GENERATOR";
    const serialOrPlateNo = (formData.get("serialOrPlateNo") as string) || "GEN-01";
    const supplierName = (formData.get("supplierName") as string) || "Equipment Lessor";
    const supplierPhone = (formData.get("supplierPhone") as string) || null;
    const projectId = (formData.get("projectId") as string) || null;
    const dailyRate = parseFloat((formData.get("dailyRate") as string) || "0");
    const monthlyRate = parseFloat((formData.get("monthlyRate") as string) || "0");
    const fuelMode = (formData.get("fuelMode") as string) || "DRY_LEASE";
    const startDateStr = formData.get("startDate") as string;
    const openingHours = parseFloat((formData.get("openingHours") as string) || "0");
    const remarks = (formData.get("remarks") as string) || null;

    const count = await prisma.equipmentAuxiliaryRental.count();
    const year = new Date().getFullYear();
    const trackingNo = `AUX-${year}-${String(count + 1).padStart(4, "0")}`;

    await prisma.equipmentAuxiliaryRental.create({
      data: {
        trackingNo,
        equipmentName,
        equipmentType,
        serialOrPlateNo,
        supplierName,
        supplierPhone,
        projectId,
        dailyRate,
        monthlyRate,
        fuelMode,
        startDate: startDateStr ? new Date(startDateStr) : new Date(),
        openingHours,
        status: "ACTIVE",
        remarks,
      },
    });

    revalidatePath("/equipment/reports");
    return { success: true, message: `Rental auxiliary equipment ${trackingNo} registered.` };
  } catch (err: any) {
    console.error("Error logging auxiliary rental:", err);
    return { success: false, message: err.message || "Failed to log auxiliary rental." };
  }
}

// 9. Log Service Vehicle Dispatch (Morning & Evening Staff Transit)
export async function logServiceVehicleTrip(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const route = (formData.get("route") as string) || "Central Depot - Project Site";
    const serviceType = (formData.get("serviceType") as string) || "MORNING";
    const plateNumber = (formData.get("plateNumber") as string) || "3-ET-XXXX";
    const driverName = (formData.get("driverName") as string) || "Staff Driver";
    const departureTime = (formData.get("departureTime") as string) || "06:30 AM";
    const arrivalTime = (formData.get("arrivalTime") as string) || "07:45 AM";
    const passengerCount = parseInt((formData.get("passengerCount") as string) || "0", 10);
    const fuelIssuedLiters = parseFloat((formData.get("fuelIssuedLiters") as string) || "0");
    const startingKm = parseFloat((formData.get("startingKm") as string) || "0");
    const closingKm = parseFloat((formData.get("closingKm") as string) || "0");
    const remarks = (formData.get("remarks") as string) || null;

    const count = await prisma.serviceVehicleRoster.count();
    const year = new Date().getFullYear();
    const rosterNo = `SVR-${year}-${String(count + 1).padStart(4, "0")}`;

    await prisma.serviceVehicleRoster.create({
      data: {
        rosterNo,
        route,
        serviceType,
        plateNumber,
        driverName,
        departureTime,
        arrivalTime,
        passengerCount,
        fuelIssuedLiters,
        startingKm,
        closingKm,
        status: "COMPLETED",
        remarks,
      },
    });

    revalidatePath("/equipment/reports");
    return { success: true, message: `Service vehicle trip ${rosterNo} recorded.` };
  } catch (err: any) {
    console.error("Error logging service vehicle:", err);
    return { success: false, message: err.message || "Failed to log service vehicle trip." };
  }
}

// 10. Register Cannibalization Record (OF/TNT/EAMD/027)
export async function createCannibalizationEntry(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const fromEquipmentType = (formData.get("fromEquipmentType") as string) || "Excavator";
    const fromPlateNo = (formData.get("fromPlateNo") as string) || "DONOR-01";
    const fromAssignedSite = (formData.get("fromAssignedSite") as string) || "Central Yard";
    const toEquipmentType = (formData.get("toEquipmentType") as string) || "Excavator";
    const toPlateNo = (formData.get("toPlateNo") as string) || "RECIPIENT-01";
    const toAssignedSite = (formData.get("toAssignedSite") as string) || "Active Site";
    const partsListJson = (formData.get("partsListJson") as string) || "[]";
    const reasonOfCannibalization = (formData.get("reasonOfCannibalization") as string) || "Urgent project requirement, awaiting foreign spare import.";
    const requestedByName = (formData.get("requestedByName") as string) || "Workshop Chief";
    const approvedByName = (formData.get("approvedByName") as string) || "Division Head";

    const count = await prisma.cannibalizationRecord.count();
    const requestNo = `CAN-${new Date().getFullYear()}-${String(count + 1).padStart(4, "0")}`;

    await prisma.cannibalizationRecord.create({
      data: {
        requestNo,
        fromEquipmentType,
        fromPlateNo,
        fromAssignedSite,
        toEquipmentType,
        toPlateNo,
        toAssignedSite,
        partsListJson,
        reasonOfCannibalization,
        requestedByName,
        approvedByName,
        status: "APPROVED",
      },
    });

    revalidatePath("/equipment/reports");
    revalidatePath("/equipment/maintenance");
    return { success: true, message: `Cannibalization record ${requestNo} created.` };
  } catch (err: any) {
    console.error("Error creating cannibalization:", err);
    return { success: false, message: err.message || "Failed to create cannibalization record." };
  }
}

// 11. Create / Update Equipment Breakdown (OF/TNT/EAMD/030)
export async function logEquipmentBreakdown(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const equipmentType = (formData.get("equipmentType") as string) || "Excavator";
    const plateNo = (formData.get("plateNo") as string) || "EQ-001";
    const category = (formData.get("category") as string) || "EARTH_MOVING";
    const reasonOfDown = (formData.get("reasonOfDown") as string) || "Hydraulic system pressure drop";
    const actionTaken = (formData.get("actionTaken") as string) || "Dispatched mechanic team with replacement pump";
    const location = (formData.get("location") as string) || "CENTRAL";
    const repairStatus = (formData.get("repairStatus") as string) || "UNDER_MAINTENANCE";
    const equipmentId = (formData.get("equipmentId") as string) || null;
    const downDateStr = formData.get("downDate") as string;
    const remarks = (formData.get("remarks") as string) || null;

    const downDate = downDateStr ? new Date(downDateStr) : new Date();

    await prisma.equipmentBreakdownReport.create({
      data: {
        reportNo: "OF/TNT/EAMD/030",
        category,
        equipmentType,
        plateNo,
        downDate,
        downDateStr: downDate.toISOString().split("T")[0],
        reasonOfDown,
        actionTaken,
        location,
        repairStatus,
        equipmentId,
        remarks,
      },
    });

    // If equipmentId is linked, update its status to MAINTENANCE
    if (equipmentId) {
      await prisma.equipment.update({
        where: { id: equipmentId },
        data: { status: "MAINTENANCE" },
      });
    }

    revalidatePath("/equipment/reports");
    revalidatePath("/equipment/maintenance");
    return { success: true, message: "Breakdown report logged and machinery marked as down." };
  } catch (err: any) {
    console.error("Error logging breakdown:", err);
    return { success: false, message: err.message || "Failed to record breakdown." };
  }
}

// 12. Update PM Schedule
export async function updatePMSchedule(id: string, formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const currentReading = parseFloat((formData.get("currentReading") as string) || "0");
    const nextServiceReading = parseFloat((formData.get("nextServiceReading") as string) || "0");
    const serviceStatus = (formData.get("serviceStatus") as string) || "ON_SCHEDULE";
    const lastServiceType = (formData.get("lastServiceType") as string) || "A";

    await prisma.preventiveMaintenanceSchedule.update({
      where: { id },
      data: {
        currentReading,
        nextServiceReading,
        serviceStatus,
        lastServiceType,
        lastServiceDate: new Date(),
        lastServiceReading: currentReading,
      },
    });

    revalidatePath("/equipment/reports");
    revalidatePath("/equipment/maintenance");
    return { success: true, message: "PM Schedule updated successfully." };
  } catch (err: any) {
    console.error("Error updating PM schedule:", err);
    return { success: false, message: err.message || "Failed to update PM schedule." };
  }
}

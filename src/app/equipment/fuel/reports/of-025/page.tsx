import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import {
  OF025ClientView,
  SerializedFuelBowser,
  SerializedFuelDispenseLog,
  SerializedFuelIntake,
  SerializedDipstickAudit,
} from "./OF025ClientView";

export const dynamic = "force-dynamic";

export default async function OF025FuelReportPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "EQUIPMENT_REQUESTS")
    : null;

  const bowserWhere =
    accessibleProjectIds !== null
      ? { projectId: { in: accessibleProjectIds } }
      : {};

  const dispenseWhere =
    accessibleProjectIds !== null
      ? { bowser: { projectId: { in: accessibleProjectIds } } }
      : {};

  const intakeWhere =
    accessibleProjectIds !== null
      ? { bowser: { projectId: { in: accessibleProjectIds } } }
      : {};

  const reconciliationWhere =
    accessibleProjectIds !== null
      ? { bowser: { projectId: { in: accessibleProjectIds } } }
      : {};

  const projectWhere =
    accessibleProjectIds !== null ? { id: { in: accessibleProjectIds } } : {};

  const [bowsersRaw, dispenseLogsRaw, intakesRaw, reconciliationsRaw, projects] =
    await Promise.all([
      prisma.fuelBowser.findMany({
        where: bowserWhere,
        include: {
          project: {
            select: {
              id: true,
              code: true,
              name: true,
            },
          },
        },
        orderBy: { bowserCode: "asc" },
      }),
      prisma.fuelDispenseLog.findMany({
        where: dispenseWhere,
        include: {
          bowser: {
            include: {
              project: {
                select: {
                  id: true,
                  code: true,
                  name: true,
                },
              },
            },
          },
        },
        orderBy: { dispenseDate: "desc" },
      }),
      prisma.fuelIntakeRecord.findMany({
        where: intakeWhere,
        include: {
          bowser: {
            select: {
              id: true,
              bowserCode: true,
            },
          },
        },
        orderBy: { intakeDate: "desc" },
      }),
      prisma.fuelDipstickReconciliation.findMany({
        where: reconciliationWhere,
        include: {
          bowser: {
            select: {
              id: true,
              bowserCode: true,
            },
          },
        },
        orderBy: { auditDate: "desc" },
      }),
      prisma.project.findMany({
        where: projectWhere,
        select: {
          id: true,
          name: true,
          code: true,
        },
        orderBy: { code: "asc" },
      }),
    ]);

  const bowsers: SerializedFuelBowser[] = bowsersRaw.map((b) => ({
    id: b.id,
    bowserCode: b.bowserCode,
    name: b.name,
    bowserType: b.bowserType,
    plateNumber: b.plateNumber,
    capacityLiters: Number(b.capacityLiters || 0),
    currentFuelBalance: Number(b.currentFuelBalance || 0),
    meterCurrentTotalizer: Number(b.meterCurrentTotalizer || 0),
    dispenserFlowMeterNo: b.dispenserFlowMeterNo,
    assignedDriver: b.assignedDriver,
    assignedDriverPhone: b.assignedDriverPhone,
    status: b.status,
    projectId: b.projectId,
    projectName: b.project?.name || "",
    projectCode: b.project?.code || "",
  }));

  const dispenseLogs: SerializedFuelDispenseLog[] = dispenseLogsRaw.map((d) => ({
    id: d.id,
    voucherNumber: d.voucherNumber,
    bowserId: d.bowserId,
    bowserCode: d.bowser?.bowserCode || "",
    projectId: d.bowser?.projectId || "",
    projectName: d.bowser?.project?.name || "",
    projectCode: d.bowser?.project?.code || "",
    equipmentId: d.equipmentId,
    equipmentCode: d.equipmentCode,
    equipmentName: d.equipmentName,
    equipmentCategory: d.equipmentCategory,
    dispenseDate: d.dispenseDate.toISOString(),
    meterBefore: Number(d.meterBefore || 0),
    meterAfter: Number(d.meterAfter || 0),
    quantityLiters: Number(d.quantityLiters || 0),
    unitPriceETB: Number(d.unitPriceETB || 0),
    totalValueETB: Number(d.totalValueETB || 0),
    currentSMU: d.currentSMU ? Number(d.currentSMU) : null,
    previousSMU: d.previousSMU ? Number(d.previousSMU) : null,
    currentOdometer: d.currentOdometer,
    previousOdometer: d.previousOdometer,
    operatingHoursDiff: d.operatingHoursDiff
      ? Number(d.operatingHoursDiff)
      : null,
    distanceDiffKm: d.distanceDiffKm,
    burnRatePerHour: d.burnRatePerHour ? Number(d.burnRatePerHour) : null,
    efficiencyKmPerL: d.efficiencyKmPerL
      ? Number(d.efficiencyKmPerL)
      : null,
    benchmarkRate: d.benchmarkRate ? Number(d.benchmarkRate) : null,
    anomalyStatus: d.anomalyStatus,
    workActivity: d.workActivity,
    siteLocation: d.siteLocation,
    equipmentOperator: d.equipmentOperator,
    dispenserOperator: d.dispenserOperator,
    verifiedBy: d.verifiedBy,
    approvedBy: d.approvedBy,
    status: d.status,
    remarks: d.remarks,
  }));

  const intakes: SerializedFuelIntake[] = intakesRaw.map((i) => ({
    id: i.id,
    intakeNumber: i.intakeNumber,
    bowserId: i.bowserId,
    bowserCode: i.bowser?.bowserCode || "",
    supplierName: i.supplierName,
    deliveryNoteNumber: i.deliveryNoteNumber,
    quantityLiters: Number(i.quantityLiters || 0),
    unitPriceETB: Number(i.unitPriceETB || 0),
    totalCostETB: Number(i.totalCostETB || 0),
    intakeDate: i.intakeDate.toISOString(),
    meterReadingBefore: i.meterReadingBefore
      ? Number(i.meterReadingBefore)
      : null,
    meterReadingAfter: i.meterReadingAfter
      ? Number(i.meterReadingAfter)
      : null,
    densityCheck: i.densityCheck ? Number(i.densityCheck) : null,
    waterDipCheck: Boolean(i.waterDipCheck),
    receivedBy: i.receivedBy,
    verifiedBy: i.verifiedBy,
    remarks: i.remarks,
  }));

  const reconciliations: SerializedDipstickAudit[] = reconciliationsRaw.map(
    (r) => ({
      id: r.id,
      auditCode: r.auditCode,
      bowserId: r.bowserId,
      bowserCode: r.bowser?.bowserCode || "",
      auditDate: r.auditDate.toISOString(),
      shiftType: r.shiftType,
      dipstickHeightCm: Number(r.dipstickHeightCm || 0),
      dipstickLiters: Number(r.dipstickLiters || 0),
      ledgerExpectedBalance: Number(r.ledgerExpectedBalance || 0),
      varianceLiters: Number(r.varianceLiters || 0),
      variancePercentage: Number(r.variancePercentage || 0),
      flowMeterReading: Number(r.flowMeterReading || 0),
      auditVerdict: r.auditVerdict,
      inspectorName: r.inspectorName,
      bowserOperatorName: r.bowserOperatorName,
      notes: r.notes,
    })
  );

  return (
    <OF025ClientView
      bowsers={bowsers}
      dispenseLogs={dispenseLogs}
      intakes={intakes}
      reconciliations={reconciliations}
      projects={projects}
    />
  );
}

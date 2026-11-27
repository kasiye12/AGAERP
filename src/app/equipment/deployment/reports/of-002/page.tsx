import { prisma } from "@/lib/prisma";
import {
  OF002ClientView,
  SerializedShiftLogDossier,
} from "./OF002ClientView";

export const dynamic = "force-dynamic";

export default async function OfficialOF002ReportPage() {
  const [shiftLogsRaw, projects] = await Promise.all([
    prisma.equipmentShiftLog.findMany({
      include: {
        deployment: {
          include: {
            equipment: true,
            project: true,
          },
        },
      },
      orderBy: { logDate: "desc" },
    }),
    prisma.project.findMany({
      select: { id: true, name: true, code: true },
      orderBy: { code: "asc" },
    }),
  ]);

  const shiftLogs: SerializedShiftLogDossier[] = shiftLogsRaw.map((l) => {
    const eq = l.deployment?.equipment;
    const prj = l.deployment?.project;

    return {
      id: l.id,
      logDate: l.logDate.toISOString(),
      shiftType: l.shiftType,
      workingStation: l.workingStation,
      operatorName: l.operatorName,
      operatorId: l.operatorId,
      activityDesc: l.activityDesc,
      openingSmu: Number(l.openingSmu || 0),
      closingSmu: Number(l.closingSmu || 0),
      totalHours: Number(l.totalHours || 0),
      workingHours: Number(l.workingHours || 0),
      idleHours: Number(l.idleHours || 0),
      idleReason: l.idleReason,
      breakdownHours: Number(l.breakdownHours || 0),
      breakdownReason: l.breakdownReason,
      fuelCouponNo: l.fuelCouponNo,
      fuelLiters: Number(l.fuelLiters || 0),
      dispenserRef: l.dispenserRef,
      fuelBurnRate: l.fuelBurnRate ? Number(l.fuelBurnRate) : null,
      status: l.status,
      verifiedBy: l.verifiedBy,
      approvedBy: l.approvedBy,
      remarks: l.remarks,

      equipmentId: l.equipmentId || eq?.id || "",
      equipmentCode: eq?.equipmentCode || "EQ-ASSET",
      equipmentName: eq?.name || "Heavy Machinery Plant",
      category: eq?.category || "Heavy",
      plateNumber: eq?.plateNumber || null,

      projectId: l.projectId || prj?.id || "",
      projectCode: prj?.code || "HO",
      projectName: prj?.name || "Main Site Operations",
      projectLocation: prj?.location || null,
    };
  });

  return <OF002ClientView shiftLogs={shiftLogs} projects={projects} />;
}

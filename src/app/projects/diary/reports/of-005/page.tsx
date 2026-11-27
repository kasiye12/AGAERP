import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import {
  OF005ClientView,
  SerializedSiteDiaryRecord,
} from "./OF005ClientView";

export const dynamic = "force-dynamic";

export default async function OfficialOF005SiteDiaryPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const [diariesRaw, projectsRaw] = await Promise.all([
    prisma.siteDailyDiary.findMany({
      include: {
        project: true,
      },
      orderBy: { logDate: "desc" },
    }),
    prisma.project.findMany({
      select: { id: true, name: true, code: true },
      orderBy: { code: "asc" },
    }),
  ]);

  const serializedRecords: SerializedSiteDiaryRecord[] = diariesRaw.map((d) => {
    // Safely parse JSON arrays for equipments, materials, boqOutputs
    let parsedEquipments: any[] = [];
    let parsedMaterials: any[] = [];
    let parsedBoqOutputs: any[] = [];

    try {
      if (d.equipmentLog) {
        parsedEquipments = JSON.parse(d.equipmentLog);
      }
    } catch (e) {
      parsedEquipments = [];
    }

    try {
      if (d.materialsLog) {
        parsedMaterials = JSON.parse(d.materialsLog);
      }
    } catch (e) {
      parsedMaterials = [];
    }

    try {
      if (d.boqOutputLog) {
        parsedBoqOutputs = JSON.parse(d.boqOutputLog);
      }
    } catch (e) {
      parsedBoqOutputs = [];
    }

    return {
      id: d.id,
      diaryNumber: d.diaryNumber,
      docRef: d.docRef || "OF/AGA/ENG/005",
      logDate: d.logDate.toISOString(),
      projectId: d.projectId,
      project: {
        id: d.project.id,
        name: d.project.name,
        code: d.project.code,
        location: d.project.location,
      },
      weather: d.weather,
      siteCondition: d.siteCondition,
      workHaltedRain: d.workHaltedRain,
      rainHoursLost: d.rainHoursLost ? Number(d.rainHoursLost) : 0,
      temperatureCelsius: d.temperatureCelsius || 24,
      shiftType: d.shiftType,
      workingHours: d.workingHours ? Number(d.workingHours) : 8,
      totalManpower: d.totalManpower,
      engineersCount: d.engineersCount,
      foremenCount: d.foremenCount,
      operatorsCount: d.operatorsCount,
      driversCount: d.driversCount,
      skilledTradesCount: d.skilledTradesCount,
      unskilledLaborCount: d.unskilledLaborCount,
      totalEquipments: d.totalEquipments,
      activeEquipments: d.activeEquipments,
      standbyEquipments: d.standbyEquipments,
      breakdownEquipments: d.breakdownEquipments,
      chainageLocation: d.chainageLocation,
      activitiesDone: d.activitiesDone,
      safetyIncidents: d.safetyIncidents,
      qaTestsConducted: d.qaTestsConducted,
      instructionsReceived: d.instructionsReceived,
      siteVisitors: d.siteVisitors,
      preparedBy: d.preparedBy,
      consultantRepresentative: d.consultantRepresentative,
      consultantApprovalStatus: d.consultantApprovalStatus,
      consultantComments: d.consultantComments,
      consultantSignedDate: d.consultantSignedDate
        ? d.consultantSignedDate.toISOString()
        : null,
      digitalSealHash: d.digitalSealHash,
      status: d.status,
      equipments: parsedEquipments,
      materials: parsedMaterials,
      boqOutputs: parsedBoqOutputs,
    };
  });

  return (
    <OF005ClientView
      records={serializedRecords}
      projects={projectsRaw}
    />
  );
}

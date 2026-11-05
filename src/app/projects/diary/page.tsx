import React from "react";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import SiteDiaryClientView from "./SiteDiaryClientView";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Site Daily Diary & Works Log (Form OF-028) | AGA Construction ERP",
  description:
    "Official ISO civil engineering site diary: daily weather conditions, trade workforce, heavy plant operating vs standby hours, material consumption, and consultant verification.",
};

export const dynamic = "force-dynamic";

interface SiteDiaryPageProps {
  searchParams?: Promise<{
    projectId?: string;
    project?: string;
  }>;
}

export default async function SiteDiaryPage({ searchParams }: SiteDiaryPageProps) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const resolvedParams = searchParams ? await searchParams : {};
  const requestedProjectId = resolvedParams.projectId || resolvedParams.project;

  const userId = (session.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "SITE_DIARY")
    : null;

  const diaryWhere =
    accessibleProjectIds !== null
      ? { projectId: { in: accessibleProjectIds } }
      : {};

  const projectWhere =
    accessibleProjectIds !== null
      ? { id: { in: accessibleProjectIds } }
      : {};

  const [diaries, projects] = await Promise.all([
    prisma.siteDailyDiary.findMany({
      where: diaryWhere,
      orderBy: { logDate: "desc" },
      take: 200,
      include: {
        project: {
          select: {
            id: true,
            code: true,
            name: true,
            location: true,
          },
        },
      },
    }),
    prisma.project.findMany({
      where: projectWhere,
      orderBy: { name: "asc" },
      select: {
        id: true,
        code: true,
        name: true,
        location: true,
      },
    }),
  ]);

  const serializedDiaries = diaries.map((d) => ({
    id: d.id,
    diaryNumber: d.diaryNumber,
    docRef: d.docRef,
    logDate: d.logDate.toISOString(),
    projectId: d.projectId,
    project: {
      id: d.project.id,
      code: d.project.code,
      name: d.project.name,
      location: d.project.location,
    },
    weather: d.weather,
    siteCondition: d.siteCondition,
    workHaltedRain: d.workHaltedRain,
    rainHoursLost: d.rainHoursLost ? Number(d.rainHoursLost) : 0,
    temperatureCelsius: d.temperatureCelsius,
    shiftType: d.shiftType,
    workingHours: Number(d.workingHours),

    totalManpower: d.totalManpower,
    engineersCount: d.engineersCount,
    foremenCount: d.foremenCount,
    operatorsCount: d.operatorsCount,
    driversCount: d.driversCount,
    skilledTradesCount: d.skilledTradesCount,
    unskilledLaborCount: d.unskilledLaborCount,
    manpowerLog: d.manpowerLog,

    totalEquipments: d.totalEquipments,
    activeEquipments: d.activeEquipments,
    standbyEquipments: d.standbyEquipments,
    breakdownEquipments: d.breakdownEquipments,
    equipmentLog: d.equipmentLog,

    materialsLog: d.materialsLog,
    chainageLocation: d.chainageLocation,
    activitiesDone: d.activitiesDone,
    boqOutputLog: d.boqOutputLog,

    safetyIncidents: d.safetyIncidents,
    qaTestsConducted: d.qaTestsConducted,
    instructionsReceived: d.instructionsReceived,
    siteVisitors: d.siteVisitors,

    preparedBy: d.preparedBy,
    consultantRepresentative: d.consultantRepresentative,
    consultantApprovalStatus: d.consultantApprovalStatus,
    consultantComments: d.consultantComments,
    consultantSignedDate: d.consultantSignedDate ? d.consultantSignedDate.toISOString() : null,
    digitalSealHash: d.digitalSealHash,
    status: d.status,
  }));

  return (
    <div className="flex-1 w-full bg-slate-50 min-h-screen">
      <SiteDiaryClientView
        diaries={serializedDiaries}
        projects={projects}
        initialProjectId={requestedProjectId}
      />
    </div>
  );
}

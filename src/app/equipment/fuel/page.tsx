import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { FuelClientView } from "./FuelClientView";

export const dynamic = "force-dynamic";

export default async function FuelLogisticsPage() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "EQUIPMENT_REQUESTS")
    : null;

  const [bowsers, dispenseLogs, intakes, reconciliations, projects, equipmentList] =
    await Promise.all([
      prisma.fuelBowser.findMany({
        where: accessibleProjectIds !== null ? { projectId: { in: accessibleProjectIds } } : undefined,
        include: {
          project: true,
        },
        orderBy: { bowserCode: "asc" },
      }),
      prisma.fuelDispenseLog.findMany({
        where: accessibleProjectIds !== null
          ? { bowser: { projectId: { in: accessibleProjectIds } } }
          : undefined,
        include: {
          bowser: {
            include: {
              project: true,
            },
          },
        },
        orderBy: { dispenseDate: "desc" },
      }),
      prisma.fuelIntakeRecord.findMany({
        where: accessibleProjectIds !== null
          ? { bowser: { projectId: { in: accessibleProjectIds } } }
          : undefined,
        include: {
          bowser: true,
        },
        orderBy: { intakeDate: "desc" },
      }),
      prisma.fuelDipstickReconciliation.findMany({
        where: accessibleProjectIds !== null
          ? { bowser: { projectId: { in: accessibleProjectIds } } }
          : undefined,
        include: {
          bowser: true,
        },
        orderBy: { auditDate: "desc" },
      }),
      prisma.project.findMany({
        where: accessibleProjectIds !== null ? { id: { in: accessibleProjectIds } } : undefined,
        select: { id: true, name: true, code: true },
        orderBy: { name: "asc" },
      }),
      prisma.equipment.findMany({
        select: {
          id: true,
          equipmentCode: true,
          name: true,
          category: true,
          plateNumber: true,
        },
        orderBy: { equipmentCode: "asc" },
      }),
    ]);

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto">
      <FuelClientView
        initialBowsers={bowsers}
        initialDispenseLogs={dispenseLogs}
        initialIntakes={intakes}
        initialReconciliations={reconciliations}
        projects={projects}
        equipmentList={equipmentList}
      />
    </div>
  );
}

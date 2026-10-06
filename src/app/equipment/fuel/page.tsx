import { prisma } from "@/lib/prisma";
import { FuelClientView } from "./FuelClientView";

export const dynamic = "force-dynamic";

export default async function FuelLogisticsPage() {
  const [bowsers, dispenseLogs, intakes, reconciliations, projects, equipmentList] =
    await Promise.all([
      prisma.fuelBowser.findMany({
        include: {
          project: true,
        },
        orderBy: { bowserCode: "asc" },
      }),
      prisma.fuelDispenseLog.findMany({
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
        include: {
          bowser: true,
        },
        orderBy: { intakeDate: "desc" },
      }),
      prisma.fuelDipstickReconciliation.findMany({
        include: {
          bowser: true,
        },
        orderBy: { auditDate: "desc" },
      }),
      prisma.project.findMany({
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

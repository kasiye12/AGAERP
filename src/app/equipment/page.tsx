import { prisma } from "@/lib/prisma";
import EquipmentDirectoryClient, { SerializedEquipment } from "./EquipmentDirectoryClient";

export const dynamic = "force-dynamic";

export default async function EquipmentPage() {
  const equipments = await prisma.equipment.findMany({
    orderBy: {
      equipmentCode: "asc",
    },
    include: {
      deployments: {
        orderBy: { deployDate: "desc" },
        take: 1,
        include: { project: true },
      },
      jobCards: {
        orderBy: { issueDate: "desc" },
        take: 1,
      },
      rentalAgreements: {
        where: { status: "ACTIVE" },
        orderBy: { agreementDate: "desc" },
        take: 1,
        include: {
          project: {
            select: { id: true, code: true, name: true, location: true },
          },
        },
      },
      _count: {
        select: {
          deployments: true,
          jobCards: true,
          rentalAgreements: true,
        },
      },
    },
  });

  const serialized: SerializedEquipment[] = equipments.map((eq) => {
    const latestDeployment = eq.deployments[0]
      ? {
          id: eq.deployments[0].id,
          deployDate: eq.deployments[0].deployDate.toISOString(),
          returnDate: eq.deployments[0].returnDate?.toISOString() || null,
          status: eq.deployments[0].status,
          meterReading: eq.deployments[0].meterReading
            ? Number(eq.deployments[0].meterReading)
            : null,
          rentalRate: eq.deployments[0].rentalRate
            ? Number(eq.deployments[0].rentalRate)
            : null,
          projectName: eq.deployments[0].project.name,
          projectCode: eq.deployments[0].project.code,
          projectLocation: eq.deployments[0].project.location,
        }
      : null;

    const latestJobCard = eq.jobCards[0]
      ? {
          id: eq.jobCards[0].id,
          jobNumber: eq.jobCards[0].jobNumber,
          issueDate: eq.jobCards[0].issueDate.toISOString(),
          complaint: eq.jobCards[0].complaint,
          serviceType: eq.jobCards[0].serviceType,
          mechanicName: eq.jobCards[0].mechanicName,
          status: eq.jobCards[0].status,
        }
      : null;

    const activeAg = eq.rentalAgreements[0] || null;
    const ownershipRole: "OWNED" | "HIRED_IN" | "HIRED_OUT" = activeAg
      ? (activeAg.agreementType as "HIRED_IN" | "HIRED_OUT")
      : "OWNED";

    const activeRentalAgreement = activeAg
      ? {
          id: activeAg.id,
          agreementNo: activeAg.agreementNo,
          agreementType: activeAg.agreementType as "HIRED_IN" | "HIRED_OUT",
          vendorOrCustomerName: activeAg.vendorOrCustomerName,
          vendorOrCustomerTin: activeAg.vendorOrCustomerTin,
          agreedHourlyRate: Number(activeAg.agreedHourlyRate),
          agreedDailyRate: activeAg.agreedDailyRate ? Number(activeAg.agreedDailyRate) : null,
          minMonthlyHours: activeAg.minMonthlyHours ? Number(activeAg.minMonthlyHours) : null,
          advancePaymentAmount: Number(activeAg.advancePaymentAmount),
          advanceRecoveredAmount: Number(activeAg.advanceRecoveredAmount),
          advanceRecoveryRatePercent: Number(activeAg.advanceRecoveryRatePercent),
          fuelMode: activeAg.fuelMode,
          status: activeAg.status,
          startDate: activeAg.startDate.toISOString(),
          endDate: activeAg.endDate ? activeAg.endDate.toISOString() : null,
          projectName: activeAg.project?.name || null,
          projectCode: activeAg.project?.code || null,
        }
      : null;

    return {
      id: eq.id,
      equipmentCode: eq.equipmentCode,
      name: eq.name,
      category: eq.category,
      plateNumber: eq.plateNumber,
      purchaseDate: eq.purchaseDate ? eq.purchaseDate.toISOString() : null,
      status: eq.status,
      latestDeployment,
      latestJobCard,
      activeRentalAgreement,
      ownershipRole,
      deploymentsCount: eq._count.deployments,
      jobCardsCount: eq._count.jobCards,
    };
  });

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
          Plant, Machinery & Heavy Equipment Asset Master
        </h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Central fleet registry, project mobilization dispatch, Service Meter Units (SMU), and workshop job card maintenance.
        </p>
      </div>

      <EquipmentDirectoryClient equipmentList={serialized} />
    </div>
  );
}

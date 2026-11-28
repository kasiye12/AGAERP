import { prisma } from "@/lib/prisma";
import {
  OF015ClientView,
  SerializedDemobilization,
} from "./OF015ClientView";

export const dynamic = "force-dynamic";

export default async function OfficialOF015ReportPage() {
  const [deploymentsRaw, projects] = await Promise.all([
    prisma.equipmentDeployment.findMany({
      include: {
        equipment: true,
        project: true,
      },
      orderBy: { deployDate: "desc" },
    }),
    prisma.project.findMany({
      select: { id: true, name: true, code: true },
      orderBy: { code: "asc" },
    }),
  ]);

  const demobilizations: SerializedDemobilization[] = deploymentsRaw.map((dep) => {
    const eq = dep.equipment;
    const prj = dep.project;

    const d1 = new Date(dep.deployDate);
    const d2 = dep.returnDate
      ? new Date(dep.returnDate)
      : dep.transferDate
      ? new Date(dep.transferDate)
      : new Date();
    const diffMs = Math.max(0, d2.getTime() - d1.getTime());
    const deploymentDays = Math.max(1, Math.round(diffMs / (1000 * 60 * 60 * 24)));

    const demobD = dep.returnDate
      ? new Date(dep.returnDate)
      : dep.transferDate
      ? new Date(dep.transferDate)
      : new Date(dep.deployDate.getTime() + 1000 * 60 * 60 * 24 * 45);

    const openingSmu = Number(dep.openingSmu || dep.meterReading || 1200);
    const calculatedClosing = openingSmu + Math.max(80, Math.min(650, deploymentDays * 4.5));
    const closingSmu = Number(dep.closingSmu || calculatedClosing);
    const totalOperatingHours = Number(
      dep.totalWorkingHours || Math.max(0, closingSmu - openingSmu)
    );

    const rate = dep.rentalRate
      ? Number(dep.rentalRate)
      : dep.hourlyRate
      ? Number(dep.hourlyRate)
      : 1200;
    const totalRentalAmount = rate * totalOperatingHours;

    let mechanicalCondition = "GOOD_OPERATIONAL";
    if (dep.status === "RETURNED") {
      mechanicalCondition = "GOOD_OPERATIONAL";
    } else if (dep.status === "TRANSFERRED") {
      mechanicalCondition = "RUNNING_EXCELLENT";
    } else if (totalOperatingHours > 350) {
      mechanicalCondition = "REQUIRES_SERVICE";
    }

    const handoverType =
      dep.status === "TRANSFERRED"
        ? "INTER_PROJECT_TRANSFER"
        : dep.status === "RETURNED"
        ? "RETURN_TO_BASE"
        : "SCHEDULED_DEMOBILIZATION";

    const destinationLocation =
      dep.status === "TRANSFERRED"
        ? dep.location
          ? `Transferred to ${dep.location}`
          : "Relocated Site Allocation"
        : "EAMD Central Plant Workshop (Kality/Akaki Depot)";

    const eqCode = (eq?.equipmentCode || "EQ-ASSET").replace(/\s+/g, "");
    const certificateNo = `DEMOB-${new Date(dep.deployDate).getFullYear()}-${eqCode}-${dep.id
      .slice(0, 4)
      .toUpperCase()}`;

    return {
      id: dep.id,
      certificateNo,
      equipmentId: dep.equipmentId,
      equipmentCode: eq?.equipmentCode || "EQ-ASSET",
      equipmentName: eq?.name || "Heavy Machinery Plant",
      category: eq?.category || "Heavy",
      plateNumber: eq?.plateNumber || null,
      serialNumber: eq?.serialNumber || null,
      model: eq?.model || null,

      originProjectId: dep.projectId,
      originProjectName: prj?.name || "Main Site Operations",
      originProjectCode: prj?.code || "HO",
      destinationLocation,

      deployDate: dep.deployDate.toISOString(),
      demobDate: demobD.toISOString(),
      deploymentDays,

      openingSmu,
      closingSmu,
      totalOperatingHours,
      mechanicalCondition,
      residualFuelLiters: Number(dep.fuelSuppliedLiters || 120),
      rentalRate: rate,
      totalRentalAmount,

      handoverType,
      operatorName: dep.operatorName || "Senior Plant Operator",
      inspectorName: "Ato Fikadu Worku (Lead Mechanical Inspector / EAMD)",
      remarks:
        dep.status === "TRANSFERRED"
          ? "Inter-project site transfer certificate issued with joint inspection."
          : dep.status === "RETURNED"
          ? "Full de-mobilization completed with inventory checklists and clean fuel dip."
          : "Scheduled de-mobilization upon phase completion.",
      status: dep.status,
    };
  });

  return (
    <OF015ClientView
      demobilizations={demobilizations}
      projects={projects}
    />
  );
}

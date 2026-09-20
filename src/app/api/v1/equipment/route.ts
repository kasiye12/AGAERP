import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { validateApiToken } from "@/lib/api-auth";

export async function GET(request: Request) {
  const isValid = await validateApiToken();
  if (!isValid) {
    return NextResponse.json({ error: "Unauthorized: Invalid or missing API Bearer Token" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const category = searchParams.get("category");

    const whereClause: any = {};
    if (status) whereClause.status = status;
    if (category) whereClause.category = category;

    const equipments = await prisma.equipment.findMany({
      where: whereClause,
      include: {
        deployments: {
          where: { status: "ACTIVE" },
          take: 1,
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
        },
        maintenanceLogs: {
          orderBy: { maintenanceDate: "desc" },
          take: 1,
          select: {
            id: true,
            maintenanceDate: true,
            type: true,
            cost: true,
          },
        },
      },
      orderBy: { equipmentCode: "asc" },
    });

    const formatted = equipments.map((eq) => {
      const activeDeployment = eq.deployments[0];
      const latestService = eq.maintenanceLogs[0];

      return {
        id: eq.id,
        code: eq.equipmentCode,
        name: eq.name,
        category: eq.category,
        plateNumber: eq.plateNumber,
        status: eq.status,
        currentLocation: activeDeployment?.project
          ? `${activeDeployment.project.name} (${activeDeployment.project.location || "On Site"})`
          : "Kality Central Workshop & Yard",
        deployment: activeDeployment
          ? {
              projectId: activeDeployment.project.id,
              projectCode: activeDeployment.project.code,
              projectName: activeDeployment.project.name,
              deployedSince: activeDeployment.deployDate,
              hourlyRentalRateETB: activeDeployment.rentalRate ? Number(activeDeployment.rentalRate) : null,
            }
          : null,
        latestMaintenance: latestService
          ? {
              lastServiceDate: latestService.maintenanceDate,
              serviceType: latestService.type,
              costETB: Number(latestService.cost || 0),
            }
          : null,
      };
    });

    return NextResponse.json({
      success: true,
      count: formatted.length,
      data: formatted,
      meta: {
        timestamp: new Date().toISOString(),
        proclamationCompliance: "ERA Machinery Telemetry & MOT Roadworthiness Protocols",
      },
    });
  } catch (error) {
    console.error("API /api/v1/equipment error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

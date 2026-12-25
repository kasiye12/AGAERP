import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isUserUniversalAdmin } from "@/lib/projectAccess";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  const userRole = (session?.user as any)?.role || "USER";

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const isUniversal = isUserUniversalAdmin(userRole);

  if (isUniversal) {
    const allProjects = await prisma.project.findMany({
      select: {
        id: true,
        code: true,
        name: true,
        status: true,
        location: true,
      },
      orderBy: { name: "asc" },
    });

    return NextResponse.json(
      {
        isUniversalAdmin: true,
        userRole,
        count: allProjects.length,
        projects: allProjects.map((p) => ({
          id: p.id,
          code: p.code,
          name: p.name,
          status: p.status,
          location: p.location,
          projectRole: "Enterprise Executive",
          isPrimary: true,
          permissions: {
            canMaterialRequests: true,
            canMaterialTransfers: true,
            canPurchaseRequests: true,
            canEquipmentRequests: true,
            canQualityReports: true,
            canSiteDiary: true,
            canMeasurements: true,
            canSubcontractors: true,
            canViewFinancials: true,
          },
        })),
      },
      {
        headers: {
          "Cache-Control": "private, max-age=30, stale-while-revalidate=60",
        },
      }
    );
  }

  const assignments = await prisma.projectAssignment.findMany({
    where: {
      userId,
      isActive: true,
    },
    include: {
      project: {
        select: {
          id: true,
          code: true,
          name: true,
          status: true,
          location: true,
        },
      },
    },
    orderBy: [{ isPrimary: "desc" }, { project: { name: "asc" } }],
  });

  return NextResponse.json({
    isUniversalAdmin: false,
    userRole,
    count: assignments.length,
    projects: assignments.map((a) => ({
      id: a.project.id,
      code: a.project.code,
      name: a.project.name,
      status: a.project.status,
      location: a.project.location,
      projectRole: a.projectRole,
      isPrimary: a.isPrimary,
      permissions: {
        canMaterialRequests: a.canMaterialRequests,
        canMaterialTransfers: a.canMaterialTransfers,
        canPurchaseRequests: a.canPurchaseRequests,
        canEquipmentRequests: a.canEquipmentRequests,
        canQualityReports: a.canQualityReports,
        canSiteDiary: a.canSiteDiary,
        canMeasurements: a.canMeasurements,
        canSubcontractors: a.canSubcontractors,
        canViewFinancials: a.canViewFinancials,
      },
    })),
  });
}

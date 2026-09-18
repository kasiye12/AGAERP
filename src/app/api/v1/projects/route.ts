import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { validateApiToken } from "@/lib/api-auth";

export async function GET(request: Request) {
  const isValid = await validateApiToken();
  if (!isValid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const projects = await prisma.project.findMany({
      where: { status: "ACTIVE" },
      select: {
        id: true,
        code: true,
        name: true,
        location: true,
        startDate: true,
        endDate: true,
        progressReports: {
          orderBy: { reportDate: 'desc' },
          take: 1,
          select: { completionLevel: true, activitiesDone: true }
        }
      }
    });

    const formatted = projects.map(p => ({
      id: p.id,
      code: p.code,
      name: p.name,
      location: p.location,
      timeline: { start: p.startDate, end: p.endDate },
      latestProgress: p.progressReports && p.progressReports.length > 0 ? {
        percentage: Number(p.progressReports[0].completionLevel),
        status: p.progressReports[0].activitiesDone
      } : null
    }));

    return NextResponse.json({
      count: formatted.length,
      data: formatted
    });
  } catch (error) {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

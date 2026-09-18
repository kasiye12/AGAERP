import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { validateApiToken } from "@/lib/api-auth";

export async function GET(request: Request) {
  const isValid = await validateApiToken();
  if (!isValid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const employees = await prisma.employee.findMany({
      where: { status: "ACTIVE" },
      select: {
        id: true,
        employeeCode: true,
        firstName: true,
        lastName: true,
        department: true,
        position: true,
      }
    });

    return NextResponse.json({
      count: employees.length,
      data: employees
    });
  } catch (error) {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q");

  if (!query || query.length < 2) {
    return NextResponse.json({ results: [] });
  }

  try {
    const [employees, projects, pos] = await Promise.all([
      // Search Employees
      prisma.employee.findMany({
        where: {
          OR: [
            { firstName: { contains: query, mode: 'insensitive' } },
            { lastName: { contains: query, mode: 'insensitive' } },
            { employeeCode: { contains: query, mode: 'insensitive' } }
          ]
        },
        take: 5,
        select: { id: true, firstName: true, lastName: true, employeeCode: true, department: true }
      }),
      // Search Projects
      prisma.project.findMany({
        where: {
          OR: [
            { name: { contains: query, mode: 'insensitive' } },
            { code: { contains: query, mode: 'insensitive' } },
            { description: { contains: query, mode: 'insensitive' } }
          ]
        },
        take: 5,
        select: { id: true, name: true, code: true, status: true }
      }),
      // Search Purchase Orders
      prisma.purchaseOrder.findMany({
        where: {
          OR: [
            { poNumber: { contains: query, mode: 'insensitive' } }
          ]
        },
        take: 5,
        select: { id: true, poNumber: true, status: true, supplier: { select: { name: true } } }
      })
    ]);

    const results = [
      ...employees.map(e => ({
        type: 'Employee',
        title: `${e.firstName} ${e.lastName}`,
        subtitle: `${e.employeeCode} • ${e.department}`,
        url: `/hr/employee/${e.id}`
      })),
      ...projects.map(p => ({
        type: 'Project',
        title: p.name,
        subtitle: `${p.code} • ${p.status}`,
        url: `/projects/${p.id}`
      })),
      ...pos.map(po => ({
        type: 'Purchase Order',
        title: po.poNumber,
        subtitle: `${po.supplier?.name || 'Unknown'} • ${po.status}`,
        url: `/procurement/orders`
      }))
    ];

    return NextResponse.json({ results });
  } catch (error) {
    console.error("Search Error:", error);
    return NextResponse.json({ results: [] }, { status: 500 });
  }
}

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
    const category = searchParams.get("category");
    const lowStock = searchParams.get("lowStock") === "true";

    const whereClause: any = {};
    if (category) {
      whereClause.category = category;
    }

    const materials = await prisma.materialItem.findMany({
      where: whereClause,
      select: {
        id: true,
        code: true,
        name: true,
        category: true,
        uom: true,
        unitCost: true,
        inventory: {
          select: {
            id: true,
            quantityOnHand: true,
            reorderLevel: true,
            store: {
              select: {
                id: true,
                name: true,
                location: true,
              },
            },
          },
        },
      },
      orderBy: { name: "asc" },
    });

    const formatted = materials
      .map((m) => {
        const totalStock = m.inventory.reduce(
          (acc: number, inv) => acc + Number(inv.quantityOnHand),
          0
        );
        const minReorder = m.inventory.reduce(
          (acc: number, inv) => (inv.reorderLevel ? Math.max(acc, Number(inv.reorderLevel)) : acc),
          0
        );
        const isBelowReorder = minReorder > 0 && totalStock <= minReorder;

        return {
          id: m.id,
          code: m.code,
          name: m.name,
          category: m.category,
          unitOfMeasure: m.uom,
          unitCostETB: Number(m.unitCost || 0),
          totalQuantityOnHand: totalStock,
          reorderThreshold: minReorder,
          isLowStock: isBelowReorder,
          depotInventory: m.inventory.map((inv) => ({
            depotId: inv.store.id,
            depotName: inv.store.name,
            location: inv.store.location,
            quantityOnHand: Number(inv.quantityOnHand),
            reorderLevel: inv.reorderLevel ? Number(inv.reorderLevel) : null,
          })),
        };
      })
      .filter((m) => (lowStock ? m.isLowStock : true));

    return NextResponse.json({
      success: true,
      count: formatted.length,
      data: formatted,
      meta: {
        timestamp: new Date().toISOString(),
        proclamationCompliance: "ES EN 197-1 / ES 28 Standard Specifications",
      },
    });
  } catch (error) {
    console.error("API /api/v1/materials error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

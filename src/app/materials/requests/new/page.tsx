import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { ArrowLeft, PackageCheck } from "lucide-react";
import { MultiItemRequestForm } from "./MultiItemRequestForm";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";

export const dynamic = "force-dynamic";

export default async function NewMaterialRequestPage() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "MATERIAL_REQUESTS")
    : null;

  const projectWhere =
    accessibleProjectIds !== null
      ? { status: "ACTIVE", id: { in: accessibleProjectIds } }
      : { status: "ACTIVE" };

  const [projects, rawMaterials, equipmentList, vehicleList] = await Promise.all([
    prisma.project.findMany({
      where: projectWhere,
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        code: true,
      },
    }),
    prisma.materialItem.findMany({
      orderBy: [{ category: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        code: true,
        uom: true,
        category: true,
        partNumber: true,
        compatibleModels: true,
        unitCost: true,
        inventory: {
          select: {
            quantityOnHand: true,
          },
        },
      },
    }),
    prisma.equipment.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        equipmentCode: true,
        plateNumber: true,
        category: true,
      },
    }),
    prisma.vehicle.findMany({
      orderBy: { plateNumber: "asc" },
      select: {
        id: true,
        plateNumber: true,
        make: true,
        model: true,
      },
    }),
  ]);

  const materials = rawMaterials.map((m) => {
    const totalStock = m.inventory.reduce(
      (sum, inv) => sum + Number(inv.quantityOnHand || 0),
      0
    );
    return {
      id: m.id,
      name: m.name,
      code: m.code,
      uom: m.uom,
      category: m.category,
      partNumber: m.partNumber,
      compatibleModels: m.compatibleModels,
      unitCost: m.unitCost ? Number(m.unitCost) : 0,
      stockOnHand: totalStock,
    };
  });

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div>
        <Link
          href="/materials/requests"
          className="inline-flex items-center gap-1.5 text-blue-600 dark:text-blue-400 hover:underline text-xs font-semibold uppercase tracking-wider mb-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Material Requisitions
        </Link>
        <h1 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white tracking-tight flex items-center gap-3">
          <span className="p-2 rounded-xl bg-blue-600 text-white shadow-md shadow-blue-500/20">
            <PackageCheck className="w-6 h-6" />
          </span>
          New Multi-Item Material Requisition (MR)
        </h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          AGA Construction ERP • Multi-Stage Approval Workflow & Site Allocation
        </p>
      </div>

      <MultiItemRequestForm
        projects={projects}
        materials={materials}
        equipment={equipmentList}
        vehicles={vehicleList}
      />
    </div>
  );
}

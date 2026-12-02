"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireModulePermission } from "@/lib/permissions";
import {
  validateFormData,
  CreateMaterialItemSchema,
  UpdateMaterialItemSchema,
} from "@/lib/validation";

function safeRevalidate(path: string) {
  try {
    revalidatePath(path);
  } catch {
    // Ignore outside request context
  }
}

export async function createMaterialItem(
  formData: FormData
): Promise<{ success: boolean; message?: string; materialId?: string }> {
  try {
    const auth = await requireModulePermission(
      undefined,
      "MATERIALS",
      "CREATE",
      "MAT_MANAGE_ITEMS"
    );
    if (!auth.allowed) {
      return {
        success: false,
        message: auth.message || "Permission Denied: Insufficient authorization to create material catalog items.",
      };
    }

    const validation = validateFormData(CreateMaterialItemSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }
    const {
      code,
      name,
      category,
      uom,
      unitCost: rawUnitCost,
      storeId,
      initialQuantity: rawInitialQty,
      reorderLevel: rawReorderLevel,
    } = validation.data;

    const unitCost = rawUnitCost || 0;
    const initialQty = rawInitialQty || 0;
    const reorderLevel = rawReorderLevel || 0;

    const existing = await prisma.materialItem.findUnique({
      where: { code },
    });

    if (existing) {
      return {
        success: false,
        message: `A material with code "${code}" already exists (${existing.name}).`,
      };
    }

    const result = await prisma.$transaction(async (tx) => {
      const catName = (category || "Construction").trim();
      const existingCat = await tx.materialCategory.findFirst({
        where: { name: catName },
      });
      if (!existingCat) {
        await tx.materialCategory.create({
          data: {
            code: `${buildCategoryCode(catName)}-${Date.now().toString().slice(-3)}`,
            name: catName,
          },
        });
      }

      const item = await tx.materialItem.create({
        data: {
          code,
          name,
          category: catName,
          uom: uom || "Piece",
          unitCost,
        },
      });

      if (storeId && (initialQty > 0 || reorderLevel > 0)) {
        await tx.inventory.create({
          data: {
            materialId: item.id,
            storeId,
            quantityOnHand: initialQty,
            reorderLevel,
          },
        });

        if (initialQty > 0) {
          const count = await tx.inventoryTransaction.count();
          await tx.inventoryTransaction.create({
            data: {
              materialId: item.id,
              storeId,
              quantity: initialQty,
              unitPrice: unitCost,
              voucherType: "SRV",
              voucherNo: `SRV-INIT-${item.code}-${String(count + 1).padStart(4, "0")}`,
              remarks: "Initial inventory catalog onboarding balance",
              status: "APPROVED",
            },
          });
        }
      }

      await tx.auditLog.create({
        data: {
          action: "CREATE_MATERIAL_ITEM",
          entity: "MaterialItem",
          entityId: item.id,
          changes: {
            code,
            name,
            category,
            uom,
            unitCost,
            initialQty,
            storeId,
          },
        },
      });

      return item;
    });

    safeRevalidate("/materials");
    safeRevalidate("/materials/inventory");
    return { success: true, materialId: result.id };
  } catch (error: any) {
    console.error("Failed to create material item:", error);
    return { success: false, message: error?.message || "Failed to create material" };
  }
}

export async function updateMaterialItem(
  formData: FormData
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(
      undefined,
      "MATERIALS",
      "UPDATE",
      "MAT_MANAGE_ITEMS"
    );
    if (!auth.allowed) {
      return {
        success: false,
        message: auth.message || "Permission Denied: Insufficient authorization to update material catalog items.",
      };
    }

    const validation = validateFormData(UpdateMaterialItemSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }
    const { id, code, name, category, uom, unitCost } = validation.data;

    const existing = await prisma.materialItem.findUnique({
      where: { code },
    });

    if (existing && existing.id !== id) {
      return {
        success: false,
        message: `Material code "${code}" is already used by another catalog item.`,
      };
    }

    const catName = (category || "Construction").trim();
    const existingCat = await prisma.materialCategory.findFirst({
      where: { name: catName },
    });
    if (!existingCat) {
      await prisma.materialCategory.create({
        data: {
          code: `${buildCategoryCode(catName)}-${Date.now().toString().slice(-3)}`,
          name: catName,
        },
      });
    }

    const item = await prisma.materialItem.update({
      where: { id },
      data: {
        code,
        name,
        category: catName,
        uom: uom || "Piece",
        unitCost: unitCost || 0,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_MATERIAL_ITEM",
        entity: "MaterialItem",
        entityId: item.id,
        changes: {
          code,
          name,
          category,
          uom,
          unitCost,
        },
      },
    });

    safeRevalidate("/materials");
    safeRevalidate("/materials/inventory");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to update material item:", error);
    return { success: false, message: error?.message || "Failed to update material" };
  }
}

export async function deleteMaterialItem(
  id: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(
      undefined,
      "MATERIALS",
      "DELETE",
      "MAT_MANAGE_ITEMS"
    );
    if (!auth.allowed) {
      return {
        success: false,
        message: auth.message || "Permission Denied: Insufficient authorization to delete material catalog items.",
      };
    }

    if (!id || typeof id !== "string") {
      return { success: false, message: "Valid Material ID is required." };
    }

    // Check if referenced in purchase order lines or requests
    const [poCount, reqCount] = await Promise.all([
      prisma.purchaseOrderLine.count({ where: { materialId: id } }),
      prisma.materialRequestItem.count({ where: { materialId: id } }),
    ]);

    if (poCount > 0 || reqCount > 0) {
      return {
        success: false,
        message: `Cannot delete material: Referenced by ${poCount} Purchase Order lines and ${reqCount} Material Requisitions.`,
      };
    }

    await prisma.$transaction(async (tx) => {
      // Delete inventory transactions and inventory balance
      await tx.inventoryTransaction.deleteMany({ where: { materialId: id } });
      await tx.inventory.deleteMany({ where: { materialId: id } });
      const item = await tx.materialItem.delete({ where: { id } });

      await tx.auditLog.create({
        data: {
          action: "DELETE_MATERIAL_ITEM",
          entity: "MaterialItem",
          entityId: id,
          changes: {
            code: item.code,
            name: item.name,
            deleted: true,
          },
        },
      });
    });

    safeRevalidate("/materials");
    safeRevalidate("/materials/inventory");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to delete material item:", error);
    return { success: false, message: error?.message || "Failed to delete material" };
  }
}

const DEFAULT_MATERIAL_CATEGORIES = [
  { code: "CAT-CONSTR", name: "Construction", description: "Structural civil materials: Cement, Rebar, Aggregates, Bitumen" },
  { code: "CAT-CONSUM", name: "Consumable", description: "Daily operational consumables, fuel, lubricants & site supplies" },
  { code: "CAT-TOOLS", name: "Tools", description: "Hand tools, formwork accessories & small plant gear" },
  { code: "CAT-ELEC", name: "Electrical", description: "Cables, switchgear, conduits, panels & lighting fixtures" },
  { code: "CAT-PLUMB", name: "Plumbing", description: "HDPE/PPR pipes, valves, sanitary fittings & drainage" },
  { code: "CAT-PPE", name: "Safety/PPE", description: "Helmets, boots, harnesses, high-vis & HSE gear" },
  { code: "CAT-FINISH", name: "Finishing", description: "Paint, ceramics, gypsum, aluminum & architectural finishes" },
];

function buildCategoryCode(name: string): string {
  const slug = name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 14);
  return `CAT-${slug || "ITEM"}`;
}

/**
 * Ensures default + distinct legacy MaterialItem categories exist in MaterialCategory
 * and returns all categories sorted alphabetically with item counts.
 */
export async function listMaterialCategoriesWithCounts(): Promise<
  { id: string; code: string; name: string; description: string | null; itemCount: number }[]
> {
  const [existingCategories, distinctItemCats] = await Promise.all([
    prisma.materialCategory.findMany({ orderBy: { name: "asc" } }),
    prisma.materialItem.groupBy({
      by: ["category"],
      _count: { category: true },
    }),
  ]);

  const existingNamesLower = new Set(
    existingCategories.map((c) => c.name.trim().toLowerCase())
  );
  const existingCodes = new Set(existingCategories.map((c) => c.code.toUpperCase()));

  const toCreate: { code: string; name: string; description: string }[] = [];

  for (const def of DEFAULT_MATERIAL_CATEGORIES) {
    if (!existingNamesLower.has(def.name.toLowerCase())) {
      let code = def.code;
      let suffix = 1;
      while (existingCodes.has(code)) {
        code = `${def.code}-${suffix++}`;
      }
      existingNamesLower.add(def.name.toLowerCase());
      existingCodes.add(code);
      toCreate.push({ code, name: def.name, description: def.description });
    }
  }

  for (const row of distinctItemCats) {
    const cleanName = (row.category || "").trim();
    if (cleanName && !existingNamesLower.has(cleanName.toLowerCase())) {
      let baseCode = buildCategoryCode(cleanName);
      let code = baseCode;
      let suffix = 1;
      while (existingCodes.has(code)) {
        code = `${baseCode}-${suffix++}`;
      }
      existingNamesLower.add(cleanName.toLowerCase());
      existingCodes.add(code);
      toCreate.push({
        code,
        name: cleanName,
        description: "Auto-synced from existing SKU catalog items",
      });
    }
  }

  if (toCreate.length > 0) {
    for (const entry of toCreate) {
      await prisma.materialCategory.upsert({
        where: { name: entry.name },
        update: {},
        create: entry,
      });
    }
  }

  const allCategories = await prisma.materialCategory.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
  });

  const countMap = new Map<string, number>();
  for (const row of distinctItemCats) {
    countMap.set((row.category || "").trim().toLowerCase(), row._count.category);
  }

  return allCategories.map((c) => ({
    id: c.id,
    code: c.code,
    name: c.name,
    description: c.description,
    itemCount: countMap.get(c.name.trim().toLowerCase()) || 0,
  }));
}

export async function createMaterialCategory(input: {
  code?: string;
  name: string;
  description?: string;
}): Promise<{
  success: boolean;
  message?: string;
  category?: { id: string; code: string; name: string; description: string | null; itemCount: number };
}> {
  try {
    const auth = await requireModulePermission(
      undefined,
      "MATERIALS",
      "CREATE",
      "MAT_MANAGE_ITEMS"
    );
    if (!auth.allowed) {
      return {
        success: false,
        message: auth.message || "Permission Denied: Insufficient authorization to create material categories.",
      };
    }

    const name = (input.name || "").trim();
    if (name.length < 2) {
      return { success: false, message: "Category name must be at least 2 characters." };
    }

    const rawCode = (input.code || "").trim().toUpperCase();
    const baseCode = rawCode || buildCategoryCode(name);

    const existing = await prisma.materialCategory.findMany();
    const duplicateName = existing.find(
      (c) => c.name.trim().toLowerCase() === name.toLowerCase()
    );
    if (duplicateName) {
      return {
        success: false,
        message: `Category "${duplicateName.name}" already exists.`,
      };
    }

    let finalCode = baseCode;
    let suffix = 1;
    const codeSet = new Set(existing.map((c) => c.code.toUpperCase()));
    if (rawCode && codeSet.has(finalCode)) {
      return {
        success: false,
        message: `Category code "${finalCode}" is already in use.`,
      };
    }
    while (codeSet.has(finalCode)) {
      finalCode = `${baseCode}-${suffix++}`;
    }

    const created = await prisma.materialCategory.create({
      data: {
        code: finalCode,
        name,
        description: (input.description || "").trim() || null,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE_MATERIAL_CATEGORY",
        entity: "MaterialCategory",
        entityId: created.id,
        changes: { code: created.code, name: created.name, description: created.description },
      },
    });

    safeRevalidate("/materials");
    safeRevalidate("/materials/inventory");

    return {
      success: true,
      category: {
        id: created.id,
        code: created.code,
        name: created.name,
        description: created.description,
        itemCount: 0,
      },
    };
  } catch (error: any) {
    console.error("Failed to create material category:", error);
    return { success: false, message: error?.message || "Failed to create category." };
  }
}

export async function updateMaterialCategory(input: {
  id: string;
  code: string;
  name: string;
  description?: string;
}): Promise<{
  success: boolean;
  message?: string;
  category?: { id: string; code: string; name: string; description: string | null };
}> {
  try {
    const auth = await requireModulePermission(
      undefined,
      "MATERIALS",
      "UPDATE",
      "MAT_MANAGE_ITEMS"
    );
    if (!auth.allowed) {
      return {
        success: false,
        message: auth.message || "Permission Denied: Insufficient authorization to update material categories.",
      };
    }

    const name = (input.name || "").trim();
    const code = (input.code || "").trim().toUpperCase();
    if (!input.id || name.length < 2 || code.length < 2) {
      return { success: false, message: "Valid category ID, code, and name are required." };
    }

    const current = await prisma.materialCategory.findUnique({ where: { id: input.id } });
    if (!current) {
      return { success: false, message: "Material category not found." };
    }

    const allCats = await prisma.materialCategory.findMany();
    const nameConflict = allCats.find(
      (c) => c.id !== input.id && c.name.trim().toLowerCase() === name.toLowerCase()
    );
    if (nameConflict) {
      return { success: false, message: `Category "${nameConflict.name}" already exists.` };
    }
    const codeConflict = allCats.find(
      (c) => c.id !== input.id && c.code.toUpperCase() === code
    );
    if (codeConflict) {
      return { success: false, message: `Category code "${code}" is already assigned.` };
    }

    const updated = await prisma.$transaction(async (tx) => {
      const cat = await tx.materialCategory.update({
        where: { id: input.id },
        data: {
          code,
          name,
          description: (input.description || "").trim() || null,
        },
      });

      if (current.name !== name) {
        await tx.materialItem.updateMany({
          where: { category: current.name },
          data: { category: name },
        });
      }

      await tx.auditLog.create({
        data: {
          action: "UPDATE_MATERIAL_CATEGORY",
          entity: "MaterialCategory",
          entityId: cat.id,
          changes: {
            previousName: current.name,
            name,
            previousCode: current.code,
            code,
          },
        },
      });

      return cat;
    });

    safeRevalidate("/materials");
    safeRevalidate("/materials/inventory");

    return {
      success: true,
      category: {
        id: updated.id,
        code: updated.code,
        name: updated.name,
        description: updated.description,
      },
    };
  } catch (error: any) {
    console.error("Failed to update material category:", error);
    return { success: false, message: error?.message || "Failed to update category." };
  }
}

export async function deleteMaterialCategory(
  id: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(
      undefined,
      "MATERIALS",
      "DELETE",
      "MAT_MANAGE_ITEMS"
    );
    if (!auth.allowed) {
      return {
        success: false,
        message: auth.message || "Permission Denied: Insufficient authorization to delete material categories.",
      };
    }

    const category = await prisma.materialCategory.findUnique({ where: { id } });
    if (!category) {
      return { success: false, message: "Material category not found." };
    }

    const itemCount = await prisma.materialItem.count({
      where: { category: category.name },
    });
    if (itemCount > 0) {
      return {
        success: false,
        message: `Cannot delete "${category.name}": ${itemCount} SKU item(s) still use this category. Rename or reassign them first.`,
      };
    }

    await prisma.$transaction(async (tx) => {
      await tx.materialCategory.delete({ where: { id } });
      await tx.auditLog.create({
        data: {
          action: "DELETE_MATERIAL_CATEGORY",
          entity: "MaterialCategory",
          entityId: id,
          changes: { code: category.code, name: category.name, deleted: true },
        },
      });
    });

    safeRevalidate("/materials");
    safeRevalidate("/materials/inventory");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to delete material category:", error);
    return { success: false, message: error?.message || "Failed to delete category." };
  }
}

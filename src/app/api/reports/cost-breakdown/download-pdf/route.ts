import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { prisma } from "@/lib/prisma";
import { buildCostBreakdownPdfDoc } from "@/app/reports/cost-breakdown/generateCostBreakdownPdf";
import { CANONICAL_CATEGORIES } from "@/app/reports/cost-breakdown/data";
import { CategoryGroup, CostBreakdownLineItem } from "@/app/reports/cost-breakdown/types";
import {
  calculateLaborAmount,
  calculateMaterialAmount,
  calculateEquipmentAmount,
  calculateProfitLoss,
} from "@/lib/engineering";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { checkUserProjectAccess, getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { getCompanySettings } from "@/lib/companySettings";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = (session.user as any)?.id;
    const accessibleProjectIds = userId
      ? await getUserAccessibleProjectIds(userId, "VIEW_FINANCIALS")
      : null;

    if (accessibleProjectIds !== null && accessibleProjectIds.length === 0) {
      return NextResponse.json({ error: "Access Denied: You lack VIEW_FINANCIALS clearance for any project." }, { status: 403 });
    }

    const searchParams = req.nextUrl.searchParams;
    const requestedProject = searchParams.get("projectId") || searchParams.get("project") || "";
    const selectedCategory = searchParams.get("category") || "All categories";
    const selectedStatus = searchParams.get("status") || "All";
    const searchQuery = searchParams.get("search") || searchParams.get("q") || "";
    const rawPreset = searchParams.get("preset") || "all";
    const activePreset = (["all", "labour", "material", "equipment", "summary"].includes(rawPreset)
      ? rawPreset
      : "all") as "all" | "labour" | "material" | "equipment" | "summary";
    const isDemo = searchParams.get("demo") === "true";
    const isLegacy = searchParams.get("legacy") === "true";

    // Fallback to static legacy file if explicitly requested
    if (isLegacy) {
      const filePath = path.join(
        process.cwd(),
        "public",
        "reports",
        "30-column-budget-cost-breakdown-report.pdf"
      );
      if (fs.existsSync(filePath)) {
        const pdfBuffer = fs.readFileSync(filePath);
        return new Response(new Uint8Array(pdfBuffer), {
          status: 200,
          headers: {
            "Content-Type": "application/pdf",
            "Content-Disposition": 'attachment; filename="30_Column_Budget_Cost_Breakdown_Report_Legacy.pdf"',
            "Content-Length": pdfBuffer.length.toString(),
            "Cache-Control": "no-store, no-cache, must-revalidate",
          },
        });
      }
    }

    // 1. Fetch Company Settings
    const companySetting = await getCompanySettings();

    let rawGroups: CategoryGroup[] = [];
    let projectName = "All Projects Portfolio";
    let projectCode = "ALL";

    // 2. Fetch Project & BOQ Data
    if (isDemo) {
      rawGroups = CANONICAL_CATEGORIES;
      projectName = "Sample Road Construction Benchmark (Demo Template)";
      projectCode = "DEMO-001";
    } else {
      let targetProject = null;
      if (requestedProject && requestedProject !== "all") {
        targetProject = await prisma.project.findFirst({
          where: {
            OR: [
              { id: requestedProject },
              { code: { equals: requestedProject, mode: "insensitive" } },
              { name: { equals: requestedProject, mode: "insensitive" } },
            ],
          },
          select: { id: true, name: true, code: true },
        });
      } else {
        // Find default project with BOQ items
        targetProject = await prisma.project.findFirst({
          where: { boqItems: { some: {} } },
          select: { id: true, name: true, code: true },
        });
      }

      if (targetProject) {
        if (userId) {
          const access = await checkUserProjectAccess(userId, targetProject.id, "VIEW_FINANCIALS");
          if (!access.allowed) {
            return NextResponse.json({ error: access.message || "Access Restricted" }, { status: 403 });
          }
        }
        projectName = targetProject.name;
        projectCode = targetProject.code;
      }

      const boqWhere = targetProject
        ? { projectId: targetProject.id }
        : accessibleProjectIds !== null
        ? { projectId: { in: accessibleProjectIds } }
        : undefined;

      const [boqItemsRaw, projectCostCategories] = await Promise.all([
        prisma.boqItem.findMany({
          where: boqWhere,
          include: {
            project: { select: { id: true, name: true, code: true } },
            costCategory: { select: { id: true, code: true, name: true, displayOrder: true } },
            laborResources: { orderBy: { createdAt: "asc" } },
            materialResources: { orderBy: { createdAt: "asc" } },
            equipmentResources: { orderBy: { createdAt: "asc" } },
          },
          orderBy: [
            { costCategory: { displayOrder: "asc" } },
            { displayOrder: "asc" },
            { itemNumber: "asc" },
          ],
        }),
        prisma.costCategory.findMany({
          where: targetProject ? { projectId: targetProject.id } : undefined,
          orderBy: { displayOrder: "asc" },
        }),
      ]);

      if (boqItemsRaw.length === 0) {
        // Fallback to demo canonical dataset if project has no BOQ items
        rawGroups = CANONICAL_CATEGORIES;
      } else {
        // Transform BOQ items
        const dbLineItems: CostBreakdownLineItem[] = boqItemsRaw.map((item) => {
          const quantity = Number(item.quantity || 0);
          const unitRate = Number(item.unitRate || 0);
          const revenue = Number(item.revenueAmount || 0) || quantity * unitRate;

          const labour = item.laborResources.map((l) => {
            const workers = Number(l.numberOfWorkers || 1);
            const hours = Number(l.totalHours || 8);
            const wage = Number(l.wagePerDay || 0);
            const amount = Number(l.amount || 0) || calculateLaborAmount(workers, hours, wage);
            return { trade: l.tradeName, no: workers, hours, wage, amount };
          });

          const material = item.materialResources.map((m) => {
            const qty = Number(m.quantity || 0);
            const rate = Number(m.unitRate || 0);
            const amount = Number(m.amount || 0) || calculateMaterialAmount(qty, rate);
            return { desc: m.description, unit: m.unit, qty, rate, amount };
          });

          const equipment = item.equipmentResources.map((e) => {
            const days = Number(e.durationDays || 1);
            const no = Number(e.numberOfUnits || 1);
            const hours = Number(e.totalHours || 8);
            const rate = Number(e.ratePerHour || 0);
            const amount = Number(e.amount || 0) || calculateEquipmentAmount(hours, rate);
            return { desc: e.description, days, no, hours, rate, amount };
          });

          const totalLabor = labour.reduce((sum, l) => sum + (l.amount || 0), 0);
          const totalMaterial = material.reduce((sum, m) => sum + (m.amount || 0), 0);
          const totalEquipment = equipment.reduce((sum, e) => sum + (e.amount || 0), 0);
          const totalBudget = totalLabor + totalMaterial + totalEquipment;
          const { profitLoss, marginPercent, status } = calculateProfitLoss(
            revenue,
            totalBudget
          );

          return {
            id: item.id,
            category: item.costCategory?.code || "A",
            itemNo: item.itemNumber,
            description: item.description,
            unit: item.unit,
            rate: unitRate,
            qty: quantity,
            revenue,
            duration: item.durationDays,
            startDate: item.plannedStartDate
              ? item.plannedStartDate.toISOString().split("T")[0]
              : null,
            endDate: item.plannedEndDate
              ? item.plannedEndDate.toISOString().split("T")[0]
              : null,
            labour,
            material,
            equipment,
            totalBudget,
            pl: profitLoss,
            marginPercent,
            status,
            projectId: item.projectId,
            projectName: item.project?.name,
          };
        });

        // Group into dynamic category groups
        const categoryGroups: CategoryGroup[] = [];
        const uncategorizedItems: CostBreakdownLineItem[] = [];
        const catMap = new Map<string, CategoryGroup>();

        for (const cat of projectCostCategories) {
          const groupTitle = cat.name.startsWith(cat.code) ? cat.name : `${cat.code}. ${cat.name}`;
          const group: CategoryGroup = {
            id: cat.id,
            title: groupTitle,
            totalRevenue: 0,
            totalBudget: 0,
            totalPl: 0,
            marginPercent: 0,
            items: [],
          };
          catMap.set(cat.id, group);
          catMap.set(cat.code.toUpperCase(), group);
          categoryGroups.push(group);
        }

        for (const item of dbLineItems) {
          const rawItem = boqItemsRaw.find((b) => b.id === item.id);
          let matchedGroup: CategoryGroup | undefined;

          if (rawItem?.costCategoryId && catMap.has(rawItem.costCategoryId)) {
            matchedGroup = catMap.get(rawItem.costCategoryId);
          } else if (item.category && catMap.has(item.category.toUpperCase())) {
            matchedGroup = catMap.get(item.category.toUpperCase());
          }

          if (matchedGroup) {
            matchedGroup.items.push(item);
          } else {
            uncategorizedItems.push(item);
          }
        }

        if (uncategorizedItems.length > 0) {
          categoryGroups.push({
            id: "uncategorized",
            title: "Uncategorized & Preliminaries",
            totalRevenue: 0,
            totalBudget: 0,
            totalPl: 0,
            marginPercent: 0,
            items: uncategorizedItems,
          });
        }

        if (categoryGroups.length === 0 && dbLineItems.length > 0) {
          categoryGroups.push({
            id: "general",
            title: "General BOQ Items",
            totalRevenue: 0,
            totalBudget: 0,
            totalPl: 0,
            marginPercent: 0,
            items: dbLineItems,
          });
        }

        rawGroups = categoryGroups;
      }
    }

    // 3. Apply Filter (Category, Status, Search)
    const filteredGroups: CategoryGroup[] = rawGroups
      .map((group) => {
        if (selectedCategory !== "All categories" && selectedCategory !== "All") {
          if (group.title !== selectedCategory && group.id !== selectedCategory) {
            return null;
          }
        }

        const matchingItems = group.items.filter((item) => {
          if (selectedStatus !== "All" && item.status !== selectedStatus) {
            return false;
          }

          if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase().trim();
            const matchesMeta =
              item.itemNo.toLowerCase().includes(q) ||
              item.description.toLowerCase().includes(q) ||
              item.unit.toLowerCase().includes(q);
            const matchesLabour = item.labour.some((l) =>
              l.trade.toLowerCase().includes(q)
            );
            const matchesMaterial = item.material.some((m) =>
              m.desc.toLowerCase().includes(q)
            );
            const matchesEquipment = item.equipment.some((e) =>
              e.desc.toLowerCase().includes(q)
            );

            if (
              !matchesMeta &&
              !matchesLabour &&
              !matchesMaterial &&
              !matchesEquipment
            ) {
              return false;
            }
          }

          return true;
        });

        const rev = matchingItems.reduce((acc, i) => acc + i.revenue, 0);
        const bud = matchingItems.reduce((acc, i) => acc + i.totalBudget, 0);
        const pl = rev - bud;

        return {
          ...group,
          items: matchingItems,
          totalRevenue: rev,
          totalBudget: bud,
          totalPl: pl,
          marginPercent: rev > 0 ? Number(((pl / rev) * 100).toFixed(1)) : 0,
        };
      })
      .filter((g): g is CategoryGroup => g !== null && g.items.length > 0);

    // 4. Calculate Financial Summary
    const totalRevenue = filteredGroups.reduce((acc, g) => acc + g.totalRevenue, 0);
    const totalBudget = filteredGroups.reduce((acc, g) => acc + g.totalBudget, 0);
    const totalPl = totalRevenue - totalBudget;
    const marginPercent =
      totalRevenue > 0 ? Number(((totalPl / totalRevenue) * 100).toFixed(1)) : 0;
    const categoryCount = filteredGroups.length;
    const allFilteredItems = filteredGroups.flatMap((g) => g.items);
    const itemCount = allFilteredItems.length;
    const profitCount = allFilteredItems.filter((i) => i.status === "PROFIT").length;
    const lossCount = allFilteredItems.filter((i) => i.status === "LOSS").length;
    const status: "PROFIT" | "LOSS" = totalPl >= 0 ? "PROFIT" : "LOSS";

    // 5. Generate Landscape A3 Dynamic PDF
    const doc = buildCostBreakdownPdfDoc({
      groups: filteredGroups,
      summary: {
        totalRevenue,
        totalBudget,
        totalPl,
        marginPercent,
        categoryCount,
        itemCount,
        profitCount,
        lossCount,
        status,
      },
      projectName,
      projectCode,
      selectedCategory,
      selectedStatus,
      searchQuery,
      activePreset,
      companySetting,
    });

    const pdfArrayBuffer = doc.output("arraybuffer");
    const pdfBuffer = Buffer.from(pdfArrayBuffer);

    const projectSlug = (projectCode || projectName || "Project").replace(/[^a-zA-Z0-9_-]/g, "_");
    const categorySlug = (selectedCategory || "All").replace(/[^a-zA-Z0-9_-]/g, "_");
    const dateStr = new Date().toISOString().split("T")[0];
    const filename = `30_Column_${projectSlug}_${categorySlug}_${dateStr}.pdf`;

    const headers = new Headers();
    headers.set("Content-Type", "application/pdf");
    headers.set("Content-Disposition", `attachment; filename="${filename}"`);
    headers.set("Content-Length", pdfBuffer.length.toString());
    headers.set("Cache-Control", "no-store, no-cache, must-revalidate");

    return new Response(pdfBuffer, {
      status: 200,
      headers,
    });
  } catch (error) {
    console.error("Error generating dynamic Cost Breakdown PDF:", error);

    // Fallback: Check if static PDF exists
    const fallbackPath = path.join(
      process.cwd(),
      "public",
      "reports",
      "30-column-budget-cost-breakdown-report.pdf"
    );
    if (fs.existsSync(fallbackPath)) {
      const pdfBuffer = fs.readFileSync(fallbackPath);
      return new Response(new Uint8Array(pdfBuffer), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": 'attachment; filename="30_Column_Budget_Cost_Breakdown_Report_Fallback.pdf"',
          "Content-Length": pdfBuffer.length.toString(),
        },
      });
    }

    return NextResponse.json(
      { error: "Failed to generate downloadable PDF report" },
      { status: 500 }
    );
  }
}

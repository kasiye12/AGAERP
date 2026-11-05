import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { seedIctCatalogIfEmpty } from "@/lib/ictManager";
import { IctClientView } from "./IctClientView";

export const dynamic = "force-dynamic";

export default async function IctManagementPage({
  searchParams,
}: {
  searchParams?: Promise<{ tab?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  // Ensure initial catalog and sample data are present
  await seedIctCatalogIfEmpty();

  const resolvedParams = searchParams ? await searchParams : {};
  const activeTab = resolvedParams?.tab || "tickets";

  const [
    ticketsRaw,
    assetsRaw,
    maintenanceJobsRaw,
    inventoryItemsRaw,
    installationsRaw,
    projectsRaw,
    employeesRaw,
    companySettingRaw,
    stockReceiptsRaw,
    stockIssuesRaw,
  ] = await Promise.all([
    prisma.ictTicket.findMany({
      include: {
        asset: true,
        project: { select: { id: true, code: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.ictAsset.findMany({
      include: {
        project: { select: { id: true, code: true, name: true } },
        assignedEmployee: { select: { id: true, firstName: true, lastName: true, employeeCode: true, department: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.ictMaintenanceJob.findMany({
      include: {
        asset: { select: { id: true, assetCode: true, name: true, currentLocation: true } },
        project: { select: { id: true, code: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.ictInventoryItem.findMany({
      orderBy: [{ category: "asc" }, { name: "asc" }],
    }),
    prisma.ictInstallation.findMany({
      include: {
        project: { select: { id: true, code: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.project.findMany({
      select: { id: true, code: true, name: true, location: true },
      orderBy: { code: "asc" },
    }),
    prisma.employee.findMany({
      select: { id: true, firstName: true, lastName: true, employeeCode: true, department: true },
      orderBy: { firstName: "asc" },
    }),
    prisma.companySetting.findFirst(),
    prisma.ictStockReceipt.findMany({
      include: {
        item: { select: { id: true, itemCode: true, name: true, unit: true } },
      },
      orderBy: { receivedDate: "desc" },
      take: 100,
    }),
    prisma.ictStockIssue.findMany({
      include: {
        item: { select: { id: true, itemCode: true, name: true, unit: true } },
        project: { select: { id: true, code: true, name: true } },
        ticket: { select: { id: true, ticketNumber: true, title: true } },
        maintenanceJob: { select: { id: true, jobNumber: true, title: true } },
      },
      orderBy: { issuedDate: "desc" },
      take: 100,
    }),
  ]);

  // Clean serialization for client component boundary
  const tickets = ticketsRaw.map((t) => ({
    ...t,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
    assignedAt: t.assignedAt ? t.assignedAt.toISOString() : null,
    firstResponseAt: t.firstResponseAt ? t.firstResponseAt.toISOString() : null,
    resolvedAt: t.resolvedAt ? t.resolvedAt.toISOString() : null,
    closedAt: t.closedAt ? t.closedAt.toISOString() : null,
    asset: t.asset
      ? {
          ...t.asset,
          purchaseCost: t.asset.purchaseCost ? Number(t.asset.purchaseCost) : 0,
          purchaseDate: t.asset.purchaseDate ? t.asset.purchaseDate.toISOString() : null,
          warrantyExpiry: t.asset.warrantyExpiry ? t.asset.warrantyExpiry.toISOString() : null,
          createdAt: t.asset.createdAt.toISOString(),
          updatedAt: t.asset.updatedAt.toISOString(),
        }
      : null,
  }));

  const assets = assetsRaw.map((a) => ({
    ...a,
    purchaseCost: a.purchaseCost ? Number(a.purchaseCost) : 0,
    purchaseDate: a.purchaseDate ? a.purchaseDate.toISOString() : null,
    warrantyExpiry: a.warrantyExpiry ? a.warrantyExpiry.toISOString() : null,
    createdAt: a.createdAt.toISOString(),
    updatedAt: a.updatedAt.toISOString(),
  }));

  const maintenanceJobs = maintenanceJobsRaw.map((j) => ({
    ...j,
    downtimeHours: j.downtimeHours ? Number(j.downtimeHours) : 0,
    laborCost: j.laborCost ? Number(j.laborCost) : 0,
    partsCost: j.partsCost ? Number(j.partsCost) : 0,
    totalCost: j.totalCost ? Number(j.totalCost) : 0,
    scheduledDate: j.scheduledDate ? j.scheduledDate.toISOString() : null,
    startDate: j.startDate ? j.startDate.toISOString() : null,
    completedDate: j.completedDate ? j.completedDate.toISOString() : null,
    createdAt: j.createdAt.toISOString(),
    updatedAt: j.updatedAt.toISOString(),
  }));

  const inventoryItems = inventoryItemsRaw.map((it) => ({
    ...it,
    quantityOnHand: Number(it.quantityOnHand || 0),
    minStockLevel: Number(it.minStockLevel || 0),
    unitCost: Number(it.unitCost || 0),
    createdAt: it.createdAt.toISOString(),
    updatedAt: it.updatedAt.toISOString(),
  }));

  const installations = installationsRaw.map((ins) => ({
    ...ins,
    scheduledDate: ins.scheduledDate ? ins.scheduledDate.toISOString() : null,
    completionDate: ins.completionDate ? ins.completionDate.toISOString() : null,
    createdAt: ins.createdAt.toISOString(),
    updatedAt: ins.updatedAt.toISOString(),
  }));

  const stockReceipts = stockReceiptsRaw.map((r) => ({
    ...r,
    quantity: Number(r.quantity),
    unitCost: Number(r.unitCost),
    totalCost: Number(r.totalCost),
    receivedDate: r.receivedDate.toISOString(),
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  }));

  const stockIssues = stockIssuesRaw.map((i) => ({
    ...i,
    quantity: Number(i.quantity),
    unitCost: Number(i.unitCost),
    totalCost: Number(i.totalCost),
    issuedDate: i.issuedDate.toISOString(),
    createdAt: i.createdAt.toISOString(),
    updatedAt: i.updatedAt.toISOString(),
  }));

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <IctClientView
          initialTab={activeTab}
          companySetting={companySettingRaw}
          tickets={tickets}
          assets={assets}
          maintenanceJobs={maintenanceJobs}
          inventoryItems={inventoryItems}
          installations={installations}
          projects={projectsRaw}
          employees={employeesRaw}
          stockReceipts={stockReceipts}
          stockIssues={stockIssues}
        />
      </div>
    </div>
  );
}

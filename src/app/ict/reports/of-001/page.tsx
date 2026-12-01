import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { seedIctCatalogIfEmpty } from "@/lib/ictManager";
import {
  OF001IctClientView,
  SerializedIctAsset,
  SerializedIctTicket,
  SerializedIctMaintenanceJob,
  SerializedIctInventoryItem,
  SerializedIctInstallation,
} from "./OF001IctClientView";

export const dynamic = "force-dynamic";

export default async function OF001IctReportPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  await seedIctCatalogIfEmpty();

  const [
    assetsRaw,
    ticketsRaw,
    jobsRaw,
    inventoryRaw,
    installationsRaw,
    projects,
  ] = await Promise.all([
    prisma.ictAsset.findMany({
      include: {
        project: { select: { id: true, code: true, name: true } },
        assignedEmployee: {
          select: {
            employeeCode: true,
            firstName: true,
            lastName: true,
            department: true,
          },
        },
        tickets: { select: { id: true } },
        maintenanceJobs: { select: { id: true, totalCost: true } },
      },
      orderBy: { assetCode: "asc" },
    }),
    prisma.ictTicket.findMany({
      include: {
        asset: { select: { assetCode: true, name: true } },
        project: { select: { code: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.ictMaintenanceJob.findMany({
      include: {
        asset: { select: { assetCode: true, name: true } },
        project: { select: { code: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.ictInventoryItem.findMany({
      orderBy: [{ category: "asc" }, { name: "asc" }],
    }),
    prisma.ictInstallation.findMany({
      include: {
        project: { select: { code: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.project.findMany({
      select: { id: true, code: true, name: true },
      orderBy: { code: "asc" },
    }),
  ]);

  const assets: SerializedIctAsset[] = assetsRaw.map((a) => {
    const maintenanceCost = a.maintenanceJobs.reduce(
      (sum, j) => sum + Number(j.totalCost || 0),
      0
    );
    return {
      id: a.id,
      assetCode: a.assetCode,
      name: a.name,
      category: a.category,
      brand: a.brand || "",
      model: a.model || "",
      serialNumber: a.serialNumber || "N/A",
      ipAddress: a.ipAddress || "",
      macAddress: a.macAddress || "",
      specs: a.specs || "",
      purchaseDate: a.purchaseDate ? a.purchaseDate.toISOString() : null,
      purchaseCost: a.purchaseCost ? Number(a.purchaseCost) : 0,
      supplierName: a.supplierName || "",
      warrantyExpiry: a.warrantyExpiry ? a.warrantyExpiry.toISOString() : null,
      condition: a.condition,
      status: a.status,
      currentLocation: a.currentLocation || "Head Office",
      department: a.department || a.assignedEmployee?.department || "ICT / Ops",
      projectId: a.projectId,
      projectCode: a.project?.code || "HO",
      projectName: a.project?.name || "Head Office",
      assignedTo: a.assignedEmployee
        ? `${a.assignedEmployee.firstName} ${a.assignedEmployee.lastName} (${a.assignedEmployee.employeeCode})`
        : "Unassigned / Shared",
      ticketsCount: a.tickets.length,
      maintenanceCost,
    };
  });

  const tickets: SerializedIctTicket[] = ticketsRaw.map((t) => ({
    id: t.id,
    ticketNumber: t.ticketNumber,
    title: t.title,
    category: t.category,
    priority: t.priority,
    status: t.status,
    requesterName: t.requesterName || "Staff Member",
    assignedToName: t.assignedToName || "ICT Helpdesk",
    assetCode: t.asset?.assetCode || null,
    projectName: t.project?.name || "Head Office",
    location: t.location || "Head Office",
    diagnosis: t.diagnosis || "",
    resolutionNotes: t.resolutionNotes || "",
    feedbackRating: t.feedbackRating,
    createdAt: t.createdAt.toISOString(),
    resolvedAt: t.resolvedAt ? t.resolvedAt.toISOString() : null,
  }));

  const maintenanceJobs: SerializedIctMaintenanceJob[] = jobsRaw.map((j) => ({
    id: j.id,
    jobNumber: j.jobNumber,
    type: j.type,
    title: j.title,
    status: j.status,
    priority: j.priority,
    assetCode: j.asset?.assetCode || "INFRA",
    assetName: j.asset?.name || "Network / Site Equipment",
    projectName: j.project?.name || "Head Office",
    assignedTechnicianName: j.assignedTechnicianName || "ICT Technician",
    downtimeHours: Number(j.downtimeHours || 0),
    laborCost: Number(j.laborCost || 0),
    partsCost: Number(j.partsCost || 0),
    totalCost: Number(j.totalCost || 0),
    findings: j.findings || "",
    actionsTaken: j.actionsTaken || "",
    scheduledDate: j.scheduledDate ? j.scheduledDate.toISOString() : null,
    completedDate: j.completedDate ? j.completedDate.toISOString() : null,
  }));

  const inventory: SerializedIctInventoryItem[] = inventoryRaw.map((it) => ({
    id: it.id,
    itemCode: it.itemCode,
    name: it.name,
    category: it.category,
    unit: it.unit,
    quantityOnHand: Number(it.quantityOnHand),
    minStockLevel: Number(it.minStockLevel),
    unitCost: Number(it.unitCost),
    totalValue: Number(it.quantityOnHand) * Number(it.unitCost),
    storeLocation: it.storeLocation || "Main ICT Store",
  }));

  const installations: SerializedIctInstallation[] = installationsRaw.map(
    (ins) => ({
      id: ins.id,
      installationNumber: ins.installationNumber,
      title: ins.title,
      type: ins.type,
      projectName: ins.project?.name || "Head Office",
      location: ins.location || "Site Camp",
      leadTechnician: ins.leadTechnician || "ICT Infrastructure Team",
      status: ins.status,
      scheduledDate: ins.scheduledDate
        ? ins.scheduledDate.toISOString()
        : null,
      completionDate: ins.completionDate
        ? ins.completionDate.toISOString()
        : null,
      signOffBy: ins.signOffBy || "Pending",
    })
  );

  return (
    <OF001IctClientView
      assets={assets}
      tickets={tickets}
      maintenanceJobs={maintenanceJobs}
      inventory={inventory}
      installations={installations}
      projects={projects}
    />
  );
}

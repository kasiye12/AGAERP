import React from "react";
import { prisma } from "@/lib/prisma";
import { DisposalClientView } from "./DisposalClientView";
import { Package, Trash2, Gavel } from "lucide-react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";

export const metadata = {
  title: "Material & Asset Disposal (MD-01) | AGA ERP",
  description: "Form Model MD-01 • Condemnation, Scrap Surveying & Public Auction Management",
};

export default async function MaterialDisposalPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "MATERIAL_TRANSFERS")
    : null;

  const recordWhere = accessibleProjectIds !== null ? { OR: [{ projectId: null }, { projectId: { in: accessibleProjectIds } }] } : undefined;
  const projectWhere = accessibleProjectIds !== null ? { id: { in: accessibleProjectIds } } : undefined;

  const records = await prisma.disposalRecord.findMany({
    where: recordWhere,
    include: {
      store: { select: { id: true, name: true, location: true } },
      project: { select: { id: true, code: true, name: true } },
    },
    orderBy: { disposalDate: "desc" },
  });

  const stores = await prisma.store.findMany({
    select: { id: true, name: true, location: true },
    orderBy: { name: "asc" },
  });

  const projects = await prisma.project.findMany({
    where: projectWhere,
    select: { id: true, code: true, name: true },
    orderBy: { code: "asc" },
  });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
              Form Model MD-01 • OF/AGA/MAT/035
            </span>
            <span className="text-xs text-slate-500 font-mono">
              Sub-Module MD • Material & Asset Disposal Management
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white mt-1">
            Material & Asset Condemnation Board (የብልሽትና የተወገዱ እቃዎች መዝገብ)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Identify obsolete stock and damaged plant (MM-MD-002), conduct technical committee surveys (MM-MD-003), authorize disposals (MM-MD-011), announce public auctions (MM-MD-007), and record statutory IFRS gain/loss de-recognition.
          </p>
        </div>
      </div>

      <DisposalClientView records={records} stores={stores} projects={projects} />
    </div>
  );
}

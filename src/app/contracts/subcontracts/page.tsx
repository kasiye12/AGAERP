import React from "react";
import { prisma } from "@/lib/prisma";
import { SubcontractClientView } from "./SubcontractClientView";
import { Briefcase, FileCheck, ShieldCheck } from "lucide-react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { isUserUniversalAdmin, getUserAccessibleProjectIds } from "@/lib/projectAccess";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Subcontract Agreements (SUB-01) | AGA ERP",
  description: "FIDIC Conditions of Subcontract for Construction (2011) & Trade Partner Administration",
};

export default async function SubcontractsPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const isUniversal = isUserUniversalAdmin(session.user);
  const accessibleProjectIds = await getUserAccessibleProjectIds(userId, "SUBCONTRACTORS");

  const agreementsWhere = accessibleProjectIds !== null ? { projectId: { in: accessibleProjectIds } } : {};
  const projectsWhere = accessibleProjectIds !== null ? { id: { in: accessibleProjectIds } } : {};
  const subcontractorsWhere = accessibleProjectIds !== null ? { projectId: { in: accessibleProjectIds } } : {};

  const [agreements, projects, subcontractors] = await Promise.all([
    prisma.subcontractAgreement.findMany({
      where: agreementsWhere,
      include: {
        project: { select: { id: true, code: true, name: true } },
        subcontractor: { select: { id: true, name: true, trade: true, tinNumber: true, vatNumber: true } },
        contract: { select: { id: true, contractNo: true, title: true } },
        rateSchedules: true,
        takeOffSheets: true,
        evaluations: true,
      },
      orderBy: { agreementDate: "desc" },
    }),
    prisma.project.findMany({
      where: projectsWhere,
      select: { id: true, code: true, name: true },
      orderBy: { code: "asc" },
    }),
    prisma.subContractor.findMany({
      where: subcontractorsWhere,
      select: { id: true, name: true, trade: true, tinNumber: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
              Form Model SUB-01 • OF/AGA/CON/065
            </span>
            <span className="text-xs text-slate-500 font-mono">
              FIDIC Conditions of Subcontract (2011)
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white mt-1">
            Subcontract Agreements & Trade Partner Contracts (የንዑስ ተቋራጮች ይፋዊ ውል)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Administer back-to-back FIDIC subcontract agreements, unit rate schedules (PA-SQA-002), measurement take-offs (PA-SQA-006), and multi-criteria statutory performance evaluations (PA-SQA-003).
          </p>
        </div>
      </div>

      <SubcontractClientView
        agreements={agreements}
        projects={projects}
        subcontractors={subcontractors}
      />
    </div>
  );
}

import React from "react";
import { prisma } from "@/lib/prisma";
import { SubcontractClientView } from "./SubcontractClientView";
import { Briefcase, FileCheck, ShieldCheck } from "lucide-react";

export const metadata = {
  title: "Subcontract Agreements (SUB-01) | TNT ERP",
  description: "FIDIC Conditions of Subcontract for Construction (2011) & Trade Partner Administration",
};

export default async function SubcontractsPage() {
  const agreements = await prisma.subcontractAgreement.findMany({
    include: {
      project: { select: { id: true, code: true, name: true } },
      subcontractor: { select: { id: true, name: true, trade: true, tinNumber: true, vatNumber: true } },
      contract: { select: { id: true, contractNo: true, title: true } },
      rateSchedules: true,
      takeOffSheets: true,
      evaluations: true,
    },
    orderBy: { agreementDate: "desc" },
  });

  const projects = await prisma.project.findMany({
    select: { id: true, code: true, name: true },
    orderBy: { code: "asc" },
  });

  const subcontractors = await prisma.subContractor.findMany({
    select: { id: true, name: true, trade: true, tinNumber: true },
    orderBy: { name: "asc" },
  });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
              Form Model SUB-01 • OF/TNT/CON/065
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

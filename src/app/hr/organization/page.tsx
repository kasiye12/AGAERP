import React from "react";
import { prisma } from "@/lib/prisma";
import { OrganizationClientView } from "./OrganizationClientView";
import { Building2, Award, Users } from "lucide-react";

export const metadata = {
  title: "Organization Structure & Grades (OM-01) | TNT ERP",
  description: "Organizational Hierarchy, Units & 10-Tier Salary Grade Scales (HR-OM-001 - HR-OM-017)",
};

export default async function OrganizationPage() {
  const units = await prisma.organizationUnit.findMany({
    orderBy: { orderIndex: "asc" },
  });

  const grades = await prisma.salaryGradeScale.findMany({
    orderBy: { orderIndex: "asc" },
  });

  const employeeCount = await prisma.employee.count({
    where: { status: "ACTIVE" },
  });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
              Form Models OM-01 & OM-02
            </span>
            <span className="text-xs text-slate-500 font-mono">
              Sub-Module OM • Organization Management
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white mt-1">
            Organization Hierarchy & Salary Grade Bands (የድርጅታዊ መዋቅርና የደመወዝ እርከኖች)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Maintain organizational hierarchy, division structures (HR-OM-002), 10-tier salary grade brackets with allowances (HR-OM-014), and statutory Ethiopian labor standards (HR-OM-017).
          </p>
        </div>
      </div>

      <OrganizationClientView
        units={units}
        grades={grades}
        employeeCount={employeeCount}
      />
    </div>
  );
}

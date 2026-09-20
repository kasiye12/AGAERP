import { prisma } from "@/lib/prisma";
import { GeneralServiceClientView } from "./GeneralServiceClientView";
import { Wrench, ChevronRight } from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function GeneralServicePage() {
  const [requests, bills, shifts, staff, users, medicalClaimsCount] =
    await Promise.all([
      prisma.facilityRequest.findMany({
        include: { requestor: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.utilityBill.findMany({
        orderBy: { dueDate: "desc" },
      }),
      prisma.shiftAssignment.findMany({
        include: { staff: true },
        orderBy: { startTime: "desc" },
      }),
      prisma.serviceStaff.findMany({
        orderBy: { staffCode: "asc" },
      }),
      prisma.user.findMany({
        select: { id: true, firstName: true, lastName: true },
        orderBy: { firstName: "asc" },
      }),
      prisma.medicalClaim.count(),
    ]);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header and Breadcrumbs */}
      <div>
        <div className="flex items-center text-xs text-slate-500 dark:text-slate-400 gap-1.5 mb-2">
          <Link href="/" className="hover:text-blue-600 transition-colors">
            ERP Central
          </Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            General Services & Facilities (GS)
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
              <Wrench className="w-7 h-7 text-blue-600 dark:text-blue-400" />
              General Services Executive Command Center (GS)
            </h1>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Corporate facility maintenance tickets, Ethiopian public utility settlement (EEU/AAWSA/Ethio Telecom), compound security shifts, and workplace safety.
            </p>
          </div>
        </div>
      </div>

      {/* Main Client Hub */}
      <GeneralServiceClientView
        requests={requests}
        bills={bills}
        shifts={shifts}
        staff={staff}
        users={users}
        medicalClaimsCount={medicalClaimsCount}
      />
    </div>
  );
}

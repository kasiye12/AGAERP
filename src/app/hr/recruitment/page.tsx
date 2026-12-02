import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { RecruitmentClientView } from "./RecruitmentClientView";
import { Briefcase, ChevronRight, UserPlus, Users } from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function RecruitmentPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }
  const [postings, employees] = await Promise.all([
    prisma.jobPosting.findMany({
      include: {
        applicants: {
          orderBy: { appliedAt: "desc" },
        },
      },
      orderBy: { postedDate: "desc" },
    }),
    prisma.employee.findMany({
      select: { employeeCode: true },
      orderBy: { employeeCode: "desc" },
    }),
  ]);

  // Compute next suggested employee code (e.g., EMP-008)
  let maxNum = 0;
  for (const emp of employees) {
    const match = emp.employeeCode.match(/EMP-(\d+)/i);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > maxNum) maxNum = num;
    }
  }
  const nextNumber = maxNum > 0 ? maxNum + 1 : employees.length + 1;
  const suggestedEmployeeCode = `EMP-${String(nextNumber).padStart(3, "0")}`;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Top Breadcrumb & Header */}
      <div>
        <div className="flex items-center text-xs text-slate-500 dark:text-slate-400 gap-1.5 mb-2">
          <Link href="/hr/directory" className="hover:text-blue-600 transition-colors">
            Human Resources
          </Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            Recruitment & Talent Acquisition Hub
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
              <Briefcase className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              Recruitment & Candidate Tracking Hub
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Authorized staff requisitions, candidate evaluation pipeline, and Ethiopian statutory onboarding under Labour Proclamation No. 1156/2019.
            </p>
          </div>
        </div>
      </div>

      {/* Main Client Hub Component */}
      <RecruitmentClientView
        postings={postings}
        suggestedEmployeeCode={suggestedEmployeeCode}
      />
    </div>
  );
}

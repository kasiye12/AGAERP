import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { FileText, Download, FileSpreadsheet, Filter } from "lucide-react";

import { ExportButtons } from "./ExportButtons";

export default async function ReportsPage({
  searchParams
}: {
  searchParams: Promise<{ domain?: string }>
}) {
  const resolvedParams = await searchParams;
  const domain = resolvedParams.domain || 'hr';

  // Fetch Data Based on Domain
  let data: any[] = [];
  
  if (domain === 'hr') {
    data = await prisma.employee.findMany({
      include: {
        leaveRequests: true,
        performanceReviews: true,
      },
      orderBy: { lastName: 'asc' }
    });
  } else if (domain === 'finance') {
    // Note: 'year' was causing a Prisma error earlier if it's not a valid field to sort by. 
    // Wait, the error was "Unknown argument `year` in `prisma.budget.findMany({ orderBy: { year: 'desc' } })`".
    // Let's fix that bug right now! Budget doesn't have `year` natively to order by. It has `id`.
    data = await prisma.budget.findMany({
      include: { project: true },
      orderBy: { id: 'desc' }
    });
  } else if (domain === 'projects') {
    data = await prisma.project.findMany({
      include: {
        phases: true,
        progressReports: true,
      },
      orderBy: { name: 'asc' }
    });
  }

  return (
    <div>
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Enterprise Reporting</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Generate, view, and export systemic tabular reports.</p>
        </div>
        <ExportButtons domain={domain} data={data} />
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-lg shadow border border-gray-200 dark:border-slate-800 overflow-hidden">
        {/* Report Domain Tabs */}
        <div className="border-b border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-950 px-4 flex space-x-6">
          <Link 
            href="?domain=hr" 
            className={`py-4 px-2 border-b-2 font-medium text-sm ${domain === 'hr' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:text-gray-300'}`}
          >
            Human Resources
          </Link>
          <Link 
            href="?domain=finance" 
            className={`py-4 px-2 border-b-2 font-medium text-sm ${domain === 'finance' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:text-gray-300'}`}
          >
            Finance & Budget
          </Link>
          <Link 
            href="?domain=projects" 
            className={`py-4 px-2 border-b-2 font-medium text-sm ${domain === 'projects' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:text-gray-300'}`}
          >
            Project Status
          </Link>
        </div>

        {/* Report Table */}
        <div className="overflow-x-auto p-4">
          <table className="min-w-full text-sm text-left border border-gray-200 dark:border-slate-800">
            
            {/* HR Report Columns */}
            {domain === 'hr' && (
              <>
                <thead className="bg-gray-100 text-gray-700 dark:text-gray-300 border-b border-gray-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2 px-3 font-bold border-r">Emp Code</th>
                    <th className="py-2 px-3 font-bold border-r">Name</th>
                    <th className="py-2 px-3 font-bold border-r">Department</th>
                    <th className="py-2 px-3 font-bold border-r">Status</th>
                    <th className="py-2 px-3 font-bold border-r text-right">Basic Salary</th>
                    <th className="py-2 px-3 font-bold">Leave Taken (Days)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.length === 0 ? <tr><td colSpan={6} className="p-4 text-center text-gray-500 dark:text-gray-400">No data found.</td></tr> : data.map((emp: any) => {
                    const approvedLeaves = emp.leaveRequests.filter((lr: any) => lr.status === 'APPROVED');
                    const leaveDays = approvedLeaves.reduce((acc: number, lr: any) => {
                      return acc + (Math.ceil((new Date(lr.endDate).getTime() - new Date(lr.startDate).getTime()) / (1000 * 3600 * 24)) + 1);
                    }, 0);

                    return (
                      <tr key={emp.id} className="hover:bg-gray-50 dark:bg-slate-950">
                        <td className="py-2 px-3 border-r font-medium text-gray-900 dark:text-white">{emp.employeeCode}</td>
                        <td className="py-2 px-3 border-r">{emp.firstName} {emp.lastName}</td>
                        <td className="py-2 px-3 border-r text-gray-600">{emp.department}</td>
                        <td className="py-2 px-3 border-r">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${emp.status === 'ACTIVE' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                            {emp.status}
                          </span>
                        </td>
                        <td className="py-2 px-3 border-r text-right font-medium">{Number(emp.basicSalary).toLocaleString()} ETB</td>
                        <td className="py-2 px-3 text-gray-600">{leaveDays}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </>
            )}

            {/* Finance Report Columns */}
            {domain === 'finance' && (
              <>
                <thead className="bg-gray-100 text-gray-700 dark:text-gray-300 border-b border-gray-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2 px-3 font-bold border-r">Budget ID</th>
                    <th className="py-2 px-3 font-bold border-r">Project / Department</th>
                    <th className="py-2 px-3 font-bold border-r">Year</th>
                    <th className="py-2 px-3 font-bold border-r text-right">Total Allocated</th>
                    <th className="py-2 px-3 font-bold border-r text-right">Total Spent</th>
                    <th className="py-2 px-3 font-bold text-right">Variance (Remaining)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.length === 0 ? <tr><td colSpan={6} className="p-4 text-center text-gray-500 dark:text-gray-400">No data found.</td></tr> : data.map((budget: any) => {
                    const allocated = Number(budget.totalAmount);
                    const spent = Number(budget.spentAmount);
                    const variance = allocated - spent;

                    return (
                      <tr key={budget.id} className="hover:bg-gray-50 dark:bg-slate-950">
                        <td className="py-2 px-3 border-r font-mono text-xs text-gray-600">{budget.id.split('-')[0]}</td>
                        <td className="py-2 px-3 border-r font-medium text-gray-900 dark:text-white">{budget.project ? budget.project.name : budget.department}</td>
                        <td className="py-2 px-3 border-r text-gray-600">{budget.year}</td>
                        <td className="py-2 px-3 border-r text-right text-indigo-700 font-medium">{allocated.toLocaleString()} ETB</td>
                        <td className="py-2 px-3 border-r text-right text-red-700 font-medium">{spent.toLocaleString()} ETB</td>
                        <td className={`py-2 px-3 text-right font-bold ${variance < 0 ? 'text-red-600' : 'text-green-600'}`}>
                          {variance.toLocaleString()} ETB
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </>
            )}

            {/* Projects Report Columns */}
            {domain === 'projects' && (
              <>
                <thead className="bg-gray-100 text-gray-700 dark:text-gray-300 border-b border-gray-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2 px-3 font-bold border-r">Project Code</th>
                    <th className="py-2 px-3 font-bold border-r">Project Name</th>
                    <th className="py-2 px-3 font-bold border-r">Client</th>
                    <th className="py-2 px-3 font-bold border-r">Status</th>
                    <th className="py-2 px-3 font-bold border-r">Phases</th>
                    <th className="py-2 px-3 font-bold">Latest Progress</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.length === 0 ? <tr><td colSpan={6} className="p-4 text-center text-gray-500 dark:text-gray-400">No data found.</td></tr> : data.map((project: any) => {
                    const latestProgress = project.progressReports.length > 0 
                      ? project.progressReports.sort((a: any, b: any) => new Date(b.reportDate).getTime() - new Date(a.reportDate).getTime())[0]
                      : null;

                    return (
                      <tr key={project.id} className="hover:bg-gray-50 dark:bg-slate-950">
                        <td className="py-2 px-3 border-r font-medium text-gray-900 dark:text-white">{project.projectCode}</td>
                        <td className="py-2 px-3 border-r font-bold">{project.name}</td>
                        <td className="py-2 px-3 border-r text-gray-600">{project.clientName}</td>
                        <td className="py-2 px-3 border-r">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800 uppercase">
                            {project.status}
                          </span>
                        </td>
                        <td className="py-2 px-3 border-r text-center">{project.phases.length}</td>
                        <td className="py-2 px-3 text-gray-600 text-xs">
                          {latestProgress ? `${Number(latestProgress.percentageComplete)}% (${latestProgress.reportDate.toLocaleDateString()})` : 'No reports'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </>
            )}

          </table>
        </div>
      </div>
    </div>
  );
}

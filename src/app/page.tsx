import { prisma } from "@/lib/prisma";
import { ProjectBudgetChart, EquipmentStatusChart } from "@/components/dashboard/Charts";
import Link from "next/link";
import { ArrowRight, Package, Briefcase, Users, FileText } from "lucide-react";

export default async function Dashboard() {
  const [projectCount, activeProjects, equipmentCount, reqCount] = await Promise.all([
    prisma.project.count(),
    prisma.project.count({ where: { status: 'ACTIVE' } }),
    prisma.equipment.count(),
    prisma.materialRequest.count({ where: { status: { in: ['PENDING_PM', 'PENDING_FINANCE'] } } })
  ]);

  const projects = await prisma.project.findMany({
    select: { name: true, budget: true },
    where: { status: 'ACTIVE' },
    take: 5
  });

  const chartData = projects.map(p => ({
    name: p.name,
    budget: p.budget ? Number(p.budget) : 0
  }));

  const eqStats = await prisma.equipment.groupBy({
    by: ['status'],
    _count: { id: true }
  });

  const pieData = eqStats.map(s => ({
    name: s.status,
    value: s._count.id
  }));

  const recentReqs = await prisma.materialRequest.findMany({
    take: 5,
    orderBy: { requestDate: 'desc' },
    include: { requestor: true, project: true }
  });

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
        <p className="mt-2 text-sm text-gray-700 dark:text-gray-300">Overview of TNT Construction & Trading activities.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white dark:bg-slate-900 rounded-lg shadow p-6">
          <div className="flex items-center">
            <Briefcase className="h-6 w-6 text-blue-500 mr-3" />
            <h2 className="text-sm font-medium text-gray-500 dark:text-gray-400">Active Projects</h2>
          </div>
          <div className="mt-2 text-3xl font-semibold text-gray-900 dark:text-white">{activeProjects} <span className="text-sm text-gray-500 dark:text-gray-400">/ {projectCount}</span></div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-lg shadow p-6">
          <div className="flex items-center">
            <Package className="h-6 w-6 text-green-500 mr-3" />
            <h2 className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Equipment</h2>
          </div>
          <div className="mt-2 text-3xl font-semibold text-gray-900 dark:text-white">{equipmentCount}</div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-lg shadow p-6">
          <div className="flex items-center">
            <FileText className="h-6 w-6 text-yellow-500 mr-3" />
            <h2 className="text-sm font-medium text-gray-500 dark:text-gray-400">Pending Requests</h2>
          </div>
          <div className="mt-2 text-3xl font-semibold text-gray-900 dark:text-white">{reqCount}</div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-lg shadow p-6">
          <div className="flex items-center">
            <Users className="h-6 w-6 text-purple-500 mr-3" />
            <h2 className="text-sm font-medium text-gray-500 dark:text-gray-400">Employees</h2>
          </div>
          <div className="mt-2 text-3xl font-semibold text-gray-900 dark:text-white">3</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        <div className="bg-white dark:bg-slate-900 shadow rounded-lg p-6">
          <h2 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Active Project Budgets</h2>
          <ProjectBudgetChart data={chartData} />
        </div>
        <div className="bg-white dark:bg-slate-900 shadow rounded-lg p-6">
          <h2 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Equipment Status</h2>
          <EquipmentStatusChart data={pieData} />
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 shadow rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-medium text-gray-900 dark:text-white">Recent Material Requests</h2>
          <Link href="/materials/requests" className="text-sm font-medium text-blue-600 hover:text-blue-500 flex items-center">
            View all <ArrowRight className="ml-1 w-4 h-4" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead>
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Request No</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Project</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Requestor</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-200">
              {recentReqs.length === 0 ? (
                <tr><td colSpan={4} className="px-6 py-4 text-center text-sm text-gray-500 dark:text-gray-400">No recent requests</td></tr>
              ) : recentReqs.map(req => (
                <tr key={req.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{req.requestNo}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{req.project?.name || '-'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{req.requestor.firstName} {req.requestor.lastName}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                    <span className={`inline-flex rounded-full px-2 text-xs font-semibold leading-5 ${
                      req.status === 'APPROVED' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {req.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

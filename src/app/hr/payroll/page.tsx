import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Printer, CheckCircle, Wallet, ArrowRight, FileText } from "lucide-react";
import {
  generateMonthlyPayroll,
  updatePayrollStatus,
  batchUpdatePayrollStatus
} from "./actions";

export default async function PayrollPage() {
  const currentMonth = new Date().getMonth() + 1;
  const currentYear = new Date().getFullYear();

  const payrolls = await prisma.payrollRecord.findMany({
    where: { month: currentMonth, year: currentYear },
    include: { employee: true },
    orderBy: { employee: { firstName: "asc" } }
  });

  const totalBasic = payrolls.reduce((acc, p) => acc + Number(p.basicSalary), 0);
  const totalAllowances = payrolls.reduce((acc, p) => acc + Number(p.allowances), 0);
  const totalTax = payrolls.reduce((acc, p) => acc + Number(p.taxAmount), 0);
  const totalPension = payrolls.reduce((acc, p) => acc + Number(p.deductions), 0);
  const totalNet = payrolls.reduce((acc, p) => acc + Number(p.netPay), 0);

  const allApproved = payrolls.length > 0 && payrolls.every((p) => p.status === "APPROVED" || p.status === "PAID");
  const allPaid = payrolls.length > 0 && payrolls.every((p) => p.status === "PAID");

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Payroll & Compensation Management
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Ethiopian statutory income tax brackets, 7% employee pension withholding, and official payslips for {currentMonth}/{currentYear}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <form action={generateMonthlyPayroll.bind(null, currentMonth, currentYear)}>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-xs font-semibold shadow-xs transition-colors"
            >
              Generate / Recalculate Payroll
            </button>
          </form>

          {payrolls.length > 0 && !allApproved && (
            <form action={batchUpdatePayrollStatus.bind(null, currentMonth, currentYear, "APPROVED")}>
              <button
                type="submit"
                className="px-3.5 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 text-xs font-semibold shadow-xs transition-colors"
              >
                Approve All Records
              </button>
            </form>
          )}

          {allApproved && !allPaid && (
            <form action={batchUpdatePayrollStatus.bind(null, currentMonth, currentYear, "PAID")}>
              <button
                type="submit"
                className="px-3.5 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-xs font-semibold shadow-xs transition-colors"
              >
                Disburse All (Bank Transfer)
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs">
          <span className="text-[11px] font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wider block">
            Basic Salaries
          </span>
          <span className="text-lg font-bold text-gray-900 dark:text-white mt-1 block">
            {totalBasic.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
          </span>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs">
          <span className="text-[11px] font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wider block">
            Allowances
          </span>
          <span className="text-lg font-bold text-gray-900 dark:text-white mt-1 block">
            {totalAllowances.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
          </span>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs">
          <span className="text-[11px] font-medium text-rose-500 uppercase tracking-wider block">
            Income Tax (Procl. 979)
          </span>
          <span className="text-lg font-bold text-rose-600 mt-1 block">
            {totalTax.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
          </span>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs">
          <span className="text-[11px] font-medium text-amber-500 uppercase tracking-wider block">
            Pension (7% POEPA)
          </span>
          <span className="text-lg font-bold text-amber-600 mt-1 block">
            {totalPension.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
          </span>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs">
          <span className="text-[11px] font-medium text-emerald-600 uppercase tracking-wider block">
            Total Net Disbursement
          </span>
          <span className="text-lg font-bold text-emerald-600 mt-1 block">
            {totalNet.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
          </span>
        </div>
      </div>

      {/* Payroll Records Table */}
      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xs border border-gray-200 dark:border-slate-800 overflow-hidden">
        <div className="p-4 border-b border-gray-100 dark:border-slate-800 flex justify-between items-center">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
            Staff Payroll Records ({payrolls.length})
          </h2>
          <span className="text-xs text-gray-400">
            Period: {currentMonth}/{currentYear}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-xs text-left divide-y divide-gray-100 dark:divide-slate-800">
            <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 dark:text-gray-400 font-semibold uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4">Department & Role</th>
                <th className="py-3 px-4 text-right">Basic Salary</th>
                <th className="py-3 px-4 text-right">Allowances</th>
                <th className="py-3 px-4 text-right">Income Tax</th>
                <th className="py-3 px-4 text-right">Pension (7%)</th>
                <th className="py-3 px-4 text-right">Net Salary</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-gray-800 dark:text-gray-200">
              {payrolls.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-gray-400 italic">
                    No payroll records generated for this month. Click "Generate / Recalculate Payroll" above.
                  </td>
                </tr>
              ) : (
                payrolls.map((pr) => (
                  <tr key={pr.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4">
                      <span className="font-semibold text-gray-900 dark:text-white block">
                        {pr.employee.firstName} {pr.employee.lastName}
                      </span>
                      <span className="text-[10px] text-gray-400">{pr.employee.employeeCode}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span>{pr.employee.department}</span>
                      <span className="text-[10px] text-gray-400 block">{pr.employee.position}</span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono">
                      {Number(pr.basicSalary).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </td>
                    <td className="py-3 px-4 text-right font-mono">
                      {Number(pr.allowances).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-rose-600 dark:text-rose-400">
                      {Number(pr.taxAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-amber-600 dark:text-amber-400">
                      {Number(pr.deductions).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {Number(pr.netPay).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${
                          pr.status === "PAID"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                            : pr.status === "APPROVED"
                            ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                            : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                        }`}
                      >
                        {pr.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/hr/payroll/payslip/${pr.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900 hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors"
                          title="View & Print Official Payslip"
                        >
                          <Printer className="w-3 h-3" />
                          Payslip
                        </Link>

                        {pr.status === "DRAFT" && (
                          <form action={updatePayrollStatus.bind(null, pr.id, "APPROVED")}>
                            <button
                              type="submit"
                              className="px-2 py-1 rounded text-[11px] font-medium bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
                              title="Approve record"
                            >
                              Approve
                            </button>
                          </form>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

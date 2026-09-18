import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { revalidatePath } from "next/cache";

export default async function PayrollPage() {
  const currentMonth = new Date().getMonth() + 1;
  const currentYear = new Date().getFullYear();

  const payrolls = await prisma.payrollRecord.findMany({
    where: { month: currentMonth, year: currentYear },
    include: { employee: true }
  });

  async function generatePayroll() {
    "use server";
    const currentMonth = new Date().getMonth() + 1;
    const currentYear = new Date().getFullYear();

    const activeEmployees = await prisma.employee.findMany({
      where: { status: 'ACTIVE' }
    });

    for (const emp of activeEmployees) {
      const basic = Number(emp.basicSalary);
      // Simplified Ethiopian Tax Brackets
      let tax = 0;
      if (basic > 10900) tax = basic * 0.35 - 1500;
      else if (basic > 7800) tax = basic * 0.30 - 955;
      else if (basic > 5200) tax = basic * 0.25 - 565;
      else if (basic > 3200) tax = basic * 0.20 - 305;
      else if (basic > 1650) tax = basic * 0.15 - 145;
      else if (basic > 600) tax = basic * 0.10 - 60;
      
      const netPay = basic - tax;

      await prisma.payrollRecord.upsert({
        where: {
          employeeId_month_year: {
            employeeId: emp.id,
            month: currentMonth,
            year: currentYear
          }
        },
        update: {
          basicSalary: basic,
          taxAmount: tax,
          netPay: netPay
        },
        create: {
          employeeId: emp.id,
          month: currentMonth,
          year: currentYear,
          basicSalary: basic,
          taxAmount: tax,
          netPay: netPay,
          status: "DRAFT"
        }
      });
    }

    revalidatePath("/hr/payroll");
  }

  return (
    <div>
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Payroll Management</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Calculate taxes, deductions, and generate payslips for {currentMonth}/{currentYear}</p>
        </div>
        <form action={generatePayroll}>
          <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm font-medium">
            Generate Payroll ({currentMonth}/{currentYear})
          </button>
        </form>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-lg shadow overflow-hidden">
        <table className="min-w-full text-sm text-left border border-gray-200 dark:border-slate-800">
          <thead className="bg-gray-100 text-gray-700 dark:text-gray-300 border-b border-gray-200 dark:border-slate-800">
            <tr>
              <th className="py-2 px-3 font-bold border-r">Employee</th>
              <th className="py-2 px-3 font-bold border-r text-right">Basic Salary</th>
              <th className="py-2 px-3 font-bold border-r text-right">Allowances</th>
              <th className="py-2 px-3 font-bold border-r text-right">Tax Amount</th>
              <th className="py-2 px-3 font-bold border-r text-right">Net Pay</th>
              <th className="py-2 px-3 font-bold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {payrolls.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-4 text-center text-gray-500 dark:text-gray-400">
                  No payroll records generated for this month. Click "Generate Payroll".
                </td>
              </tr>
            ) : (
              payrolls.map((pr: any) => (
                <tr key={pr.id} className="hover:bg-gray-50 dark:bg-slate-950">
                  <td className="py-2 px-3 border-r font-medium text-gray-900 dark:text-white">
                    {pr.employee.firstName} {pr.employee.lastName}
                  </td>
                  <td className="py-2 px-3 border-r text-right">{Number(pr.basicSalary).toLocaleString()} ETB</td>
                  <td className="py-2 px-3 border-r text-right">{Number(pr.allowances).toLocaleString()} ETB</td>
                  <td className="py-2 px-3 border-r text-right text-red-600">{Number(pr.taxAmount).toLocaleString()} ETB</td>
                  <td className="py-2 px-3 border-r text-right text-green-700 font-bold">{Number(pr.netPay).toLocaleString()} ETB</td>
                  <td className="py-2 px-3">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-yellow-100 text-yellow-800">
                      {pr.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Building2, Wallet } from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";

const MONTH_NAMES = [
  "",
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December"
];

export default async function PayslipDetailPage({
  params
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params;

  const record = await prisma.payrollRecord.findUnique({
    where: { id },
    include: { employee: true }
  });

  if (!record) {
    notFound();
  }

  const emp = record.employee;
  const basic = Number(record.basicSalary);
  const allowances = Number(record.allowances);
  const grossEarnings = basic + allowances;
  const tax = Number(record.taxAmount);
  const pension7 = Number(record.deductions); // 7% employee pension
  const totalDeductions = tax + pension7;
  const netPay = Number(record.netPay);

  // 11% Employer Pension (Statutory contribution)
  const employerPension11 = basic * 0.11;

  const monthName = MONTH_NAMES[record.month] || `Month ${record.month}`;

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-16">
      {/* Top Action Bar - Hidden in Print */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <Link
          href="/hr/payroll"
          className="inline-flex items-center text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to Payroll Records
        </Link>
        <div className="flex items-center gap-3">
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider ${
              record.status === "PAID"
                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                : record.status === "APPROVED"
                ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
            }`}
          >
            Status: {record.status}
          </span>
          <PrintButton label="Print Official Payslip" />
        </div>
      </div>

      {/* Official Printable Payslip Sheet */}
      <div className="bg-white dark:bg-slate-900 shadow-xl rounded-xl border border-gray-200 dark:border-slate-800 p-8 sm:p-12 print:shadow-none print:border-none print:p-0 print:m-0 print:max-w-none print:text-black">
        {/* Header */}
        <div className="border-b-2 border-gray-900 dark:border-white pb-6 mb-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Building2 className="w-8 h-8 text-blue-600 print:text-black" />
                <span className="text-2xl font-black tracking-tight text-gray-900 dark:text-white print:text-black">
                  TNT CONSTRUCTION & TRADING
                </span>
              </div>
              <p className="text-xs text-gray-600 dark:text-gray-400 print:text-gray-600 font-medium tracking-wide mt-1">
                HUMAN RESOURCES & PAYROLL DIVISION
              </p>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 print:text-gray-600 mt-0.5">
                Kirkos Subcity, Addis Ababa, Ethiopia | TIN: 0048192841
              </p>
            </div>
            <div className="text-left sm:text-right text-xs text-gray-600 dark:text-gray-400 print:text-gray-600">
              <span className="inline-block px-3 py-1 bg-gray-100 dark:bg-slate-800 print:bg-gray-100 font-bold text-gray-900 dark:text-white print:text-black rounded">
                PAY PERIOD: {monthName.toUpperCase()} {record.year}
              </span>
              <p className="text-[11px] text-gray-500 print:text-gray-600 mt-1">
                Disbursement Date: Last Day of {monthName} {record.year}
              </p>
            </div>
          </div>

          <div className="mt-4 text-center">
            <h2 className="text-base font-bold tracking-wider text-gray-900 dark:text-white print:text-black uppercase border-y border-gray-200 dark:border-slate-800 print:border-gray-400 py-1 inline-block px-6">
              EMPLOYEE SALARY PAYSLIP
            </h2>
          </div>
        </div>

        {/* Employee Identification Metadata */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-lg bg-gray-50 dark:bg-slate-950/50 print:bg-transparent border border-gray-200 dark:border-slate-800 print:border-gray-300 text-xs mb-6">
          <div>
            <span className="text-gray-400 dark:text-gray-500 block text-[10px] uppercase font-bold">
              Employee Name
            </span>
            <span className="font-bold text-gray-900 dark:text-white print:text-black text-sm">
              {emp.firstName} {emp.lastName}
            </span>
          </div>
          <div>
            <span className="text-gray-400 dark:text-gray-500 block text-[10px] uppercase font-bold">
              Employee Code
            </span>
            <span className="font-semibold text-gray-800 dark:text-gray-200 print:text-black">
              {emp.employeeCode}
            </span>
          </div>
          <div>
            <span className="text-gray-400 dark:text-gray-500 block text-[10px] uppercase font-bold">
              Department
            </span>
            <span className="text-gray-800 dark:text-gray-200 print:text-black">
              {emp.department}
            </span>
          </div>
          <div>
            <span className="text-gray-400 dark:text-gray-500 block text-[10px] uppercase font-bold">
              Designation
            </span>
            <span className="text-gray-800 dark:text-gray-200 print:text-black">
              {emp.position}
            </span>
          </div>
          <div>
            <span className="text-gray-400 dark:text-gray-500 block text-[10px] uppercase font-bold">
              TIN Number
            </span>
            <span className="text-gray-800 dark:text-gray-200 print:text-black">
              {emp.tinNumber || "003819284"}
            </span>
          </div>
          <div>
            <span className="text-gray-400 dark:text-gray-500 block text-[10px] uppercase font-bold">
              Pension Scheme ID
            </span>
            <span className="text-gray-800 dark:text-gray-200 print:text-black">
              {emp.pensionId || "PEN-82914"}
            </span>
          </div>
          <div>
            <span className="text-gray-400 dark:text-gray-500 block text-[10px] uppercase font-bold">
              Employment Type
            </span>
            <span className="text-gray-800 dark:text-gray-200 print:text-black uppercase">
              {emp.employmentType || "PERMANENT"}
            </span>
          </div>
          <div>
            <span className="text-gray-400 dark:text-gray-500 block text-[10px] uppercase font-bold">
              Bank Account (CBE)
            </span>
            <span className="text-gray-800 dark:text-gray-200 print:text-black font-mono">
              {emp.bankAccount || "1000284918241"}
            </span>
          </div>
        </div>

        {/* Dual Table: Earnings & Deductions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          {/* Earnings */}
          <div className="border border-gray-200 dark:border-slate-800 print:border-gray-300 rounded-lg overflow-hidden">
            <div className="bg-emerald-50 dark:bg-emerald-950/50 print:bg-gray-100 px-4 py-2 border-b border-gray-200 dark:border-slate-800 font-bold text-xs text-emerald-800 dark:text-emerald-300 print:text-black">
              EARNINGS
            </div>
            <table className="min-w-full text-xs divide-y divide-gray-100 dark:divide-slate-800">
              <tbody>
                <tr className="hover:bg-gray-50/50 dark:hover:bg-slate-800/30">
                  <td className="py-2.5 px-4 text-gray-700 dark:text-gray-300 print:text-black">
                    Basic Monthly Salary
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono font-medium text-gray-900 dark:text-white print:text-black">
                    {basic.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </td>
                </tr>
                <tr className="hover:bg-gray-50/50 dark:hover:bg-slate-800/30">
                  <td className="py-2.5 px-4 text-gray-700 dark:text-gray-300 print:text-black">
                    Site / Transport Allowance
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono font-medium text-gray-900 dark:text-white print:text-black">
                    {allowances.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </td>
                </tr>
              </tbody>
              <tfoot className="bg-gray-50 dark:bg-slate-950/70 print:bg-gray-50 border-t border-gray-200 dark:border-slate-800 font-bold">
                <tr>
                  <td className="py-2.5 px-4 text-gray-900 dark:text-white print:text-black">
                    Gross Earnings
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono text-emerald-600 print:text-black">
                    {grossEarnings.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Deductions */}
          <div className="border border-gray-200 dark:border-slate-800 print:border-gray-300 rounded-lg overflow-hidden">
            <div className="bg-rose-50 dark:bg-rose-950/50 print:bg-gray-100 px-4 py-2 border-b border-gray-200 dark:border-slate-800 font-bold text-xs text-rose-800 dark:text-rose-300 print:text-black">
              STATUTORY DEDUCTIONS
            </div>
            <table className="min-w-full text-xs divide-y divide-gray-100 dark:divide-slate-800">
              <tbody>
                <tr className="hover:bg-gray-50/50 dark:hover:bg-slate-800/30">
                  <td className="py-2.5 px-4 text-gray-700 dark:text-gray-300 print:text-black">
                    Employment Income Tax (Proclamation 979/2016)
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono font-medium text-gray-900 dark:text-white print:text-black">
                    {tax.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </td>
                </tr>
                <tr className="hover:bg-gray-50/50 dark:hover:bg-slate-800/30">
                  <td className="py-2.5 px-4 text-gray-700 dark:text-gray-300 print:text-black">
                    Employee Pension Fund (7% of Basic)
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono font-medium text-gray-900 dark:text-white print:text-black">
                    {pension7.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </td>
                </tr>
              </tbody>
              <tfoot className="bg-gray-50 dark:bg-slate-950/70 print:bg-gray-50 border-t border-gray-200 dark:border-slate-800 font-bold">
                <tr>
                  <td className="py-2.5 px-4 text-gray-900 dark:text-white print:text-black">
                    Total Deductions
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono text-rose-600 print:text-black">
                    {totalDeductions.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* Net Take-Home Pay Banner */}
        <div className="mb-6 p-4 rounded-xl bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-slate-800 dark:to-slate-800/70 border-2 border-blue-200 dark:border-blue-900 print:border-black print:bg-transparent flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Wallet className="w-6 h-6 text-blue-600 print:text-black" />
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 print:text-gray-600">
                Net Salary Payable
              </span>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 print:text-gray-600">
                Direct Electronic Transfer to Commercial Bank of Ethiopia (CBE)
              </p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-2xl font-black font-mono text-blue-700 dark:text-blue-400 print:text-black">
              {netPay.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
            </span>
          </div>
        </div>

        {/* Informational Statutory Employer Pension Contribution */}
        <div className="mb-8 p-3 rounded-lg bg-gray-50 dark:bg-slate-950/40 print:bg-transparent border border-gray-200 dark:border-slate-800 print:border-gray-300 text-[11px] text-gray-500 dark:text-gray-400 print:text-gray-600 flex justify-between items-center">
          <span>
            <strong>Statutory Employer Pension (11%):</strong> Remitted by TNT Construction & Trading to POEPA on employee behalf:
          </span>
          <span className="font-mono font-semibold text-gray-800 dark:text-gray-200 print:text-black">
            {employerPension11.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
          </span>
        </div>

        {/* Authorization & Employee Acknowledgment Sign-off */}
        <div className="grid grid-cols-3 gap-6 pt-6 border-t-2 border-gray-300 dark:border-slate-700 print:border-gray-400 text-center text-xs">
          <div>
            <div className="h-16 border-b border-gray-400 dark:border-slate-600 print:border-black flex items-end justify-center pb-1">
              <span className="text-[10px] text-gray-400 italic">HR Prepared</span>
            </div>
            <p className="font-bold text-gray-900 dark:text-white print:text-black mt-1.5">Prepared By</p>
            <p className="text-[10px] text-gray-500 dark:text-gray-400 print:text-gray-600">HR Personnel Officer</p>
          </div>

          <div>
            <div className="h-16 border-b border-gray-400 dark:border-slate-600 print:border-black flex items-end justify-center pb-1">
              <span className="text-[10px] text-gray-400 italic">Finance Verified</span>
            </div>
            <p className="font-bold text-gray-900 dark:text-white print:text-black mt-1.5">Certified By</p>
            <p className="text-[10px] text-gray-500 dark:text-gray-400 print:text-gray-600">Payroll Accountant</p>
          </div>

          <div>
            <div className="h-16 border-b border-gray-400 dark:border-slate-600 print:border-black flex items-end justify-center pb-1">
              <span className="text-[10px] text-gray-400 italic">Employee Signature & Date</span>
            </div>
            <p className="font-bold text-gray-900 dark:text-white print:text-black mt-1.5">Received By</p>
            <p className="text-[10px] text-gray-500 dark:text-gray-400 print:text-gray-600">Employee Signature</p>
          </div>
        </div>
      </div>
    </div>
  );
}

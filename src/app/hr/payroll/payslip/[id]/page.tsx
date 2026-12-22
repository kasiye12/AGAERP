import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Wallet, Calculator, Building2 } from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLetterhead } from "@/components/common/CompanyLetterhead";
import { TaxDrilldownView } from "@/components/common/TaxDrilldownModal";
import { formatBilingualPayrollPeriod, getEthiopianPayrollMonthName } from "@/lib/ethiopianCalendar";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { checkUserProjectAccess } from "@/lib/projectAccess";
import { getPayrollPermissions } from "@/lib/permissions";
import { getCompanySettings } from "@/lib/companySettings";
import { calculateEmployeeAge } from "@/lib/ethiopianPayrollTax";

export default async function PayslipDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const payrollPerms = await getPayrollPermissions(userId);
  if (!payrollPerms.canView) {
    redirect("/unauthorized?from=/hr/payroll&module=HR");
  }
  const { id } = await params;

  const [record, companySetting] = await Promise.all([
    prisma.payrollRecord.findUnique({
      where: { id },
      include: { employee: true },
    }),
    getCompanySettings(),
  ]);

  if (!record) {
    notFound();
  }

  const emp = record.employee;

  if (emp.projectId && userId) {
    const hasAccess = await checkUserProjectAccess(userId, emp.projectId, "VIEW_FINANCIALS");
    if (!hasAccess) {
      redirect("/unauthorized");
    }
  }
  const basic = Number(record.basicSalary);
  const rawAllowances = Number(record.allowances);
  const storedTr = Number((record as any).transportAllowance || 0);
  const storedOther = Number((record as any).otherAllowances || 0);
  const hasSplit = storedTr > 0 || storedOther > 0;
  const transportAllowance = hasSplit ? storedTr : Math.min(rawAllowances, 2200);
  const otherAllowances = hasSplit ? storedOther : Math.max(0, rawAllowances - transportAllowance);
  const allowances = hasSplit
    ? Math.round((transportAllowance + otherAllowances) * 100) / 100
    : rawAllowances;
  const overtimePay = Number((record as any).overtimePay || 0);
  const overtimeHours = Number((record as any).overtimeHours || 0);
  const bonusAmount = Number((record as any).bonusAmount || 0);
  const absenceDays = Number((record as any).absenceDays || 0);
  const absenceDeduction = Number((record as any).absenceDeduction || 0);
  const otherDeductions = Number((record as any).otherDeductions || 0);
  const perDiemAllowance = Number((record as any).perDiemAllowance || 0);
  const nonTaxablePerDiem = Number((record as any).nonTaxablePerDiem ?? perDiemAllowance);
  const grossEarnings = basic + allowances + overtimePay + bonusAmount + perDiemAllowance;
  const tax = Number(record.taxAmount);
  const loanDeduction = Number(record.loanDeduction || 0);

  // Evaluate Statutory Pension Exemption Rules (POEPA Proclamation No. 1268/2022)
  const retAge = Number(emp.retirementAge ?? 60);
  const empAge = calculateEmployeeAge(emp.dateOfBirth);
  const isOver60 = empAge !== null && empAge >= retAge;
  const isMultiCompany = Boolean(emp.hasOtherCompanyPension);
  const configuredEmpRate = Number((record as any).employeePensionRate ?? emp.employeePensionRate ?? 7);
  const configuredOrgRate = Number((record as any).employerPensionRate ?? emp.employerPensionRate ?? 11);

  const rawPension =
    record.employeePension !== null && record.employeePension !== undefined
      ? Number(record.employeePension)
      : Math.max(0, Math.round(basic * (configuredEmpRate / 100) * 100) / 100);
  const rawOrgPension =
    record.employerPension !== null && record.employerPension !== undefined
      ? Number(record.employerPension)
      : Math.round(basic * (configuredOrgRate / 100) * 100) / 100;

  const isPensionExempt =
    isOver60 ||
    isMultiCompany ||
    Boolean(record.isPensionExempt) ||
    Boolean(emp.isPensionExempt) ||
    (rawPension === 0 && rawOrgPension === 0 && configuredEmpRate === 0 && configuredOrgRate === 0);

  const pension7 = isPensionExempt ? 0 : rawPension;
  const empPensionRateDisplay = isPensionExempt ? 0 : configuredEmpRate;

  const totalDeductions =
    Math.round((tax + pension7 + loanDeduction + absenceDeduction + otherDeductions) * 100) / 100;
  const netPay = Number(record.netPay);

  const monthName = getEthiopianPayrollMonthName(record.month);
  const periodInfo = formatBilingualPayrollPeriod(record.month, record.year);

  const letterheadSettings = companySetting;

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
          <PrintButton label="Print Official Payslip (ደመወዝ ወረቀት አትም)" />
        </div>
      </div>

      {/* Official Printable Payslip using CompanyLetterhead */}
      <div className="flex justify-center">
        <CompanyLetterhead
          referenceNo={`OF/AGA/PAY/${record.year}/${String(record.month).padStart(2, "0")}/${emp.employeeCode}`}
          dateStr={`${periodInfo.ethiopianMonthAmharic} ${periodInfo.ethiopianYear} ዓ.ም (${monthName} ${record.year})`}
          settings={letterheadSettings}
          className="print:shadow-none print:border-none"
        >
          {/* Document Title */}
          <div className="text-center mb-6">
            <h2 className="text-lg font-black tracking-wider text-gray-900 uppercase border-y-2 border-blue-900 py-1 inline-block px-8">
              EMPLOYEE SALARY PAYSLIP (የሠራተኛ የደመወዝ ክፍያ ማረጋገጫ)
            </h2>
            <p className="text-xs text-blue-900 font-bold mt-1">
              PAY PERIOD: {periodInfo.ethiopianMonthAmharic} {periodInfo.ethiopianYear} ዓ.ም ({monthName.toUpperCase()} {record.year}) • DISBURSEMENT VIA COMMERCIAL BANK OF ETHIOPIA (CBE)
            </p>
          </div>

          {/* Employee Identification Metadata */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-gray-50 border border-gray-200 text-xs mb-6 font-sans">
            <div>
              <span className="text-gray-400 block text-[10px] uppercase font-bold">
                Employee Name (የሠራተኛው ስም)
              </span>
              <span className="font-bold text-gray-900 text-sm">
                {emp.nameAmharic || `${emp.firstName} ${emp.lastName}`}
              </span>
            </div>
            <div>
              <span className="text-gray-400 block text-[10px] uppercase font-bold">
                Employee Code (መለያ ቁጥር)
              </span>
              <span className="font-mono font-semibold text-gray-800">
                {emp.employeeCode}
              </span>
            </div>
            <div>
              <span className="text-gray-400 block text-[10px] uppercase font-bold">
                Department (መምሪያ)
              </span>
              <span className="text-gray-800 font-medium">
                {emp.departmentAmharic || emp.department}
              </span>
            </div>
            <div>
              <span className="text-gray-400 block text-[10px] uppercase font-bold">
                Designation (የስራ መደብ)
              </span>
              <span className="text-gray-800 font-medium">
                {emp.positionAmharic || emp.position}
              </span>
            </div>
            <div>
              <span className="text-gray-400 block text-[10px] uppercase font-bold">
                TIN Number (የግብር ከፋይ ቁጥር)
              </span>
              <span className="font-mono text-gray-800">
                {emp.tinNumber || "N/A"}
              </span>
            </div>
            <div>
              <span className="text-gray-400 block text-[10px] uppercase font-bold">
                Pension ID (የጡረታ መለያ)
              </span>
              <span className="font-mono text-gray-800">
                {emp.pensionId || "PEN-ET-00981"}
              </span>
            </div>
            <div>
              <span className="text-gray-400 block text-[10px] uppercase font-bold">
                Employment Type
              </span>
              <span className="text-gray-800 uppercase font-semibold">
                {emp.employmentType || "PERMANENT"}
              </span>
            </div>
            <div>
              <span className="text-gray-400 block text-[10px] uppercase font-bold">
                Bank Account (CBE)
              </span>
              <span className="font-mono text-gray-800 font-medium">
                {emp.bankAccount || "1000284918241"}
              </span>
            </div>
          </div>

          {/* Dual Table: Earnings & Deductions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6 font-sans">
            {/* Earnings */}
            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <div className="bg-emerald-50 px-4 py-2 border-b border-gray-200 font-bold text-xs text-emerald-900">
                EARNINGS (ገቢዎች)
              </div>
              <table className="min-w-full text-xs divide-y divide-gray-100">
                <tbody>
                  <tr>
                    <td className="py-2 px-4 text-gray-700">Basic Monthly Salary</td>
                    <td className="py-2 px-4 text-right font-mono font-medium text-gray-900">
                      {basic.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </td>
                  </tr>
                  {transportAllowance > 0 && (
                    <tr>
                      <td className="py-2 px-4 text-emerald-800">
                        Transport Allowance (Non-Taxable)
                      </td>
                      <td className="py-2 px-4 text-right font-mono font-medium text-emerald-700">
                        {transportAllowance.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                      </td>
                    </tr>
                  )}
                  {otherAllowances > 0 && (
                    <tr>
                      <td className="py-2 px-4 text-gray-700">
                        Professional / Site Allowance (Taxable)
                      </td>
                      <td className="py-2 px-4 text-right font-mono font-medium text-gray-900">
                        {otherAllowances.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                      </td>
                    </tr>
                  )}
                  {overtimePay > 0 && (
                    <tr>
                      <td className="py-2 px-4 text-gray-700">
                        Overtime Pay ({overtimeHours} hrs)
                      </td>
                      <td className="py-2 px-4 text-right font-mono font-medium text-amber-700">
                        {overtimePay.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                      </td>
                    </tr>
                  )}
                  {bonusAmount > 0 && (
                    <tr>
                      <td className="py-2 px-4 text-gray-700">Bonus / Incentive</td>
                      <td className="py-2 px-4 text-right font-mono font-medium text-indigo-700">
                        {bonusAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                      </td>
                    </tr>
                  )}
                  {perDiemAllowance > 0 && (
                    <tr>
                      <td className="py-2 px-4 text-emerald-800">
                        Per Diem Allowance (ውሎ አበል • Non-Taxable)
                      </td>
                      <td className="py-2 px-4 text-right font-mono font-semibold text-emerald-700">
                        {perDiemAllowance.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                      </td>
                    </tr>
                  )}
                </tbody>
                <tfoot className="bg-gray-50 border-t border-gray-200 font-bold">
                  <tr>
                    <td className="py-2 px-4 text-gray-900">Gross Earnings</td>
                    <td className="py-2 px-4 text-right font-mono text-emerald-700">
                      {grossEarnings.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Deductions */}
            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <div className="bg-rose-50 px-4 py-2 border-b border-gray-200 font-bold text-xs text-rose-900">
                STATUTORY DEDUCTIONS (ተቀናሾች)
              </div>
              <table className="min-w-full text-xs divide-y divide-gray-100">
                <tbody>
                  <tr>
                    <td className="py-2 px-4 text-gray-700">
                      Income Tax (Proclamation 979/2016)
                    </td>
                    <td className="py-2 px-4 text-right font-mono font-medium text-gray-900">
                      {tax.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 px-4 text-gray-700">
                      Employee Pension ({empPensionRateDisplay}% of Basic)
                    </td>
                    <td className="py-2 px-4 text-right font-mono font-medium text-gray-900">
                      {isPensionExempt ? (
                        <span className="text-gray-500 font-semibold">0.00 ETB (Exempt)</span>
                      ) : (
                        `${pension7.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB`
                      )}
                    </td>
                  </tr>
                  {absenceDeduction > 0 && (
                    <tr>
                      <td className="py-2 px-4 text-gray-700">
                        Absenteeism Deduction ({absenceDays} days)
                      </td>
                      <td className="py-2 px-4 text-right font-mono font-medium text-rose-700">
                        {absenceDeduction.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                      </td>
                    </tr>
                  )}
                  {loanDeduction > 0 && (
                    <tr>
                      <td className="py-2 px-4 text-gray-700">
                        Employee Loan / Advance (የብድር ተቀናሽ - Labour Procl. 1156/2019)
                      </td>
                      <td className="py-2 px-4 text-right font-mono font-medium text-amber-700">
                        {loanDeduction.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                      </td>
                    </tr>
                  )}
                  {otherDeductions > 0 && (
                    <tr>
                      <td className="py-2 px-4 text-gray-700">Other Deductions</td>
                      <td className="py-2 px-4 text-right font-mono font-medium text-gray-900">
                        {otherDeductions.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                      </td>
                    </tr>
                  )}
                </tbody>
                <tfoot className="bg-gray-50 border-t border-gray-200 font-bold">
                  <tr>
                    <td className="py-2 px-4 text-gray-900">Total Deductions</td>
                    <td className="py-2 px-4 text-right font-mono text-rose-700">
                      {totalDeductions.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Net Take-Home Pay Banner */}
          <div className="mb-6 p-4 rounded-xl bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-200 flex flex-col sm:flex-row items-center justify-between gap-2 font-sans">
            <div className="flex items-center gap-2">
              <Wallet className="w-6 h-6 text-blue-600" />
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-gray-600">
                  Net Salary Payable (የተጣራ ተከፋይ ደመወዝ)
                </span>
                <p className="text-[11px] text-gray-500">
                  Direct Electronic Remittance to Employee CBE Account: {emp.bankAccount || "1000284918241"}
                </p>
              </div>
            </div>
            <div className="text-right">
              <span className="text-2xl font-black font-mono text-blue-700">
                {netPay.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
              </span>
            </div>
          </div>

          {/* Statutory Tax & Pension Progressive Drilldown Section */}
          <div className="mb-6 border border-gray-200 rounded-xl p-4 bg-gray-50/50">
            <div className="flex items-center gap-2 mb-3">
              <Calculator className="w-4 h-4 text-blue-600" />
              <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider">
                FDRE Statutory Income Tax &amp; Pension Drilldown Breakdown
              </h3>
            </div>
            <TaxDrilldownView
              basicSalary={Math.max(0, basic - absenceDeduction)}
              allowances={allowances + overtimePay + bonusAmount + perDiemAllowance}
              exemptAllowances={transportAllowance + nonTaxablePerDiem}
              showEmployerPension={true}
              isPensionExempt={isPensionExempt}
              pensionExemptReason={isOver60 ? "OVER_60" : isMultiCompany ? "OTHER_COMPANY_PENSION" : "SALARY_SHEET_EXEMPT"}
            />
          </div>

          {/* Authorization & Employee Acknowledgment Sign-off */}
          <div className="grid grid-cols-4 gap-4 pt-6 border-t-2 border-gray-300 text-center text-xs font-sans">
            <div>
              <div className="h-12 border-b border-gray-400 flex items-end justify-center pb-1">
                <span className="text-[10px] text-gray-400 italic">Hanna M.</span>
              </div>
              <p className="font-bold text-gray-900 mt-1.5">Prepared By</p>
              <p className="text-[10px] text-gray-500">HR Personnel Officer</p>
            </div>

            <div>
              <div className="h-12 border-b border-gray-400 flex items-end justify-center pb-1">
                <span className="text-[10px] text-gray-400 italic">Menbere Fikadu</span>
              </div>
              <p className="font-bold text-gray-900 mt-1.5">Checked By</p>
              <p className="text-[10px] text-gray-500">Senior Accountant</p>
            </div>

            <div>
              <div className="h-12 border-b border-gray-400 flex items-end justify-center pb-1">
                <span className="text-[10px] text-gray-400 italic">Selam H/Michael</span>
              </div>
              <p className="font-bold text-gray-900 mt-1.5">Approved By</p>
              <p className="text-[10px] text-gray-500">General Manager</p>
            </div>

            <div>
              <div className="h-12 border-b border-gray-400 flex items-end justify-center pb-1">
                <span className="text-[10px] text-gray-400 italic">Employee Signature &amp; Date</span>
              </div>
              <p className="font-bold text-gray-900 mt-1.5">Received By</p>
              <p className="text-[10px] text-gray-500">{emp.firstName} {emp.lastName}</p>
            </div>
          </div>
        </CompanyLetterhead>
      </div>
    </div>
  );
}

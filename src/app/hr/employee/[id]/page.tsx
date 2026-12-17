import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { checkUserProjectAccess } from "@/lib/projectAccess";
import {
  ArrowLeft,
  UserCircle,
  Briefcase,
  Calendar,
  CreditCard,
  ShieldCheck,
  ShieldAlert,
  ArrowRightLeft,
  GraduationCap,
  Award,
  Clock,
  Printer,
  Building2,
  Phone,
  FileText,
  Activity,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Scale,
  ChevronRight,
  TrendingUp,
  Sparkles,
  BadgeCheck,
  Layers,
} from "lucide-react";
import {
  EditEmployeeModal,
  DeleteEmployeeModal,
  EmployeeStatusButton,
  TransferEmployeeModal,
  DisciplinaryModal,
  EmployeeModalData,
} from "@/app/hr/directory/EmployeeModals";
import { EmployeePhotoUploader } from "@/components/hr/EmployeePhotoUploader";
import { TaxDrilldownModal } from "@/components/common/TaxDrilldownModal";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { EmployeePerformanceCard } from "./EmployeePerformanceCard";
import { EmployeeTimesheetCard } from "./EmployeeTimesheetCard";
import { EmployeeDisciplineCard } from "./EmployeeDisciplineCard";
import { EmployeeClearanceCard } from "./EmployeeClearanceCard";
import { EmployeeSafetyIncidentCard } from "./EmployeeSafetyIncidentCard";
import { EmployeeLeaveRosterCard } from "./EmployeeLeaveRosterCard";
import { EmployeeLoanCard } from "./EmployeeLoanCard";
import { EmployeePerDiemCard } from "./EmployeePerDiemCard";
import { EmployeeFinanceProfileCard } from "./EmployeeFinanceProfileCard";
import { EmployeeFinanceDossierData } from "@/components/finance/EmployeeFinanceDossierModal";

export const dynamic = "force-dynamic";

export default async function EmployeeFilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = await params;

  const emp = await prisma.employee.findUnique({
    where: { id: resolvedParams.id },
    include: {
      leaveRequests: {
        orderBy: { appliedAt: "desc" },
      },
      trainingSessions: {
        orderBy: { date: "desc" },
      },
      performanceReviews: {
        orderBy: { dateConducted: "desc" },
      },
      medicalClaims: {
        include: { facility: true },
        orderBy: { filingDate: "desc" },
      },
      payrollRecords: {
        include: {
          loanInstallments: true,
        },
        orderBy: [{ year: "desc" }, { month: "desc" }],
      },
      employeeLoans: {
        include: {
          installments: {
            orderBy: { installmentNo: "asc" },
          },
          repayments: {
            orderBy: { repaymentDate: "desc" },
          },
          project: true,
        },
        orderBy: { requestedAt: "desc" },
      },
      officialLetters: {
        orderBy: { createdAt: "desc" },
      },
      timesheets: {
        include: { project: true },
        orderBy: [{ year: "desc" }, { month: "desc" }],
      },
      disciplinaryRecords: {
        include: { project: true },
        orderBy: { effectiveDate: "desc" },
      },
      clearanceRecords: {
        include: { project: true },
        orderBy: { terminationDate: "desc" },
      },
      safetyIncidents: {
        include: { project: true },
        orderBy: { incidentDate: "desc" },
      },
      annualLeaveRosters: {
        include: { project: true },
        orderBy: [{ calendarYear: "desc" }, { scheduledStart: "asc" }],
      },
      personnelActions: {
        orderBy: { effectiveDate: "desc" },
      },
      perDiemClaims: {
        include: { project: true },
        orderBy: [{ year: "desc" }, { month: "desc" }, { departureDate: "desc" }],
      },
    },
  });

  if (!emp) {
    notFound();
  }

  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  if (emp.projectId && userId) {
    const hasAccess = await checkUserProjectAccess(userId, emp.projectId);
    if (!hasAccess) {
      redirect("/unauthorized");
    }
  }

  // Fetch department details, official salary grade scale, and company settings
  const [deptRecord, salaryGradeRecord, companySetting] = await Promise.all([
    prisma.department.findFirst({
      where: {
        OR: [
          { name: emp.department },
          { code: emp.department },
          { name: { contains: emp.department, mode: "insensitive" } },
        ],
      },
    }),
    prisma.salaryGrade.findFirst({
      where: {
        OR: [
          { code: emp.grade || "" },
          { name: { contains: emp.grade || "", mode: "insensitive" } },
        ],
      },
    }),
    prisma.companySetting.findFirst(),
  ]);

  const basicSalaryNum = Number(emp.basicSalary);
  const hireDate = new Date(emp.hireDate);
  const now = new Date();
  const daysSinceHire = Math.max(0, Math.floor((now.getTime() - hireDate.getTime()) / 86400000));
  // Approx. 60 working days (~70 calendar days on Ethiopia's 6-day/48h workweek)
  const isInProbation =
    emp.status === "ACTIVE" &&
    (emp.employmentType === "PROBATION" || daysSinceHire < 70);
  const tenureYears = Math.floor(
    (now.getTime() - hireDate.getTime()) / (1000 * 60 * 60 * 24 * 365.25)
  );
  const tenureMonths = Math.floor(
    ((now.getTime() - hireDate.getTime()) / (1000 * 60 * 60 * 24 * 30.4)) % 12
  );

  const divisionName = emp.division || deptRecord?.division || "Engineering & Project Delivery Division";

  const gradeMin = salaryGradeRecord ? Number(salaryGradeRecord.minBasicSalary) : 20000;
  const gradeMid = salaryGradeRecord ? Number(salaryGradeRecord.midBasicSalary) : 30000;
  const gradeMax = salaryGradeRecord ? Number(salaryGradeRecord.maxBasicSalary) : 45000;
  const gradeTransport = salaryGradeRecord ? Number(salaryGradeRecord.transportAllowance) : 2200;

  const compaRatio = gradeMid > 0 ? Math.round((basicSalaryNum / gradeMid) * 1000) / 10 : 100;
  const rangeProgress =
    gradeMax > gradeMin
      ? Math.min(100, Math.max(5, ((basicSalaryNum - gradeMin) / (gradeMax - gradeMin)) * 100))
      : 50;

  const modalData: EmployeeModalData = {
    id: emp.id,
    employeeCode: emp.employeeCode,
    firstName: emp.firstName,
    lastName: emp.lastName,
    nameAmharic: emp.nameAmharic,
    departmentAmharic: deptRecord?.nameAmharic || undefined,
    positionAmharic: emp.positionAmharic,
    dateOfBirth: emp.dateOfBirth ? emp.dateOfBirth.toISOString().split("T")[0] : undefined,
    maritalStatus: emp.maritalStatus || undefined,
    gender: emp.gender,
    division: divisionName,
    department: emp.department,
    position: emp.position,
    basicSalary: basicSalaryNum,
    employmentType: emp.employmentType,
    hireDate: emp.hireDate.toISOString(),
    grade: emp.grade,
    scale: emp.scale,
    tinNumber: emp.tinNumber,
    pensionId: emp.pensionId,
    bankAccount: emp.bankAccount,
    educationLevel: emp.educationLevel,
    fieldOfStudy: emp.fieldOfStudy,
    emergencyContact: emp.emergencyContact,
    status: emp.status,
    photoUrl: emp.photoUrl || undefined,
  };

  const avgPerfScore =
    emp.performanceReviews.length > 0
      ? (
          emp.performanceReviews.reduce((acc, r) => acc + Number(r.score), 0) /
          emp.performanceReviews.length
        ).toFixed(1)
      : "N/A";

  const financePromotions = emp.personnelActions
    .filter((pa) => pa.actionType === "PROMOTE_EMPLOYEE")
    .map((pa) => ({
      id: pa.id,
      actionNumber: pa.actionNumber,
      title: pa.title,
      effectiveDate: pa.effectiveDate.toISOString(),
      previousPosition: pa.previousPosition,
      newPosition: pa.newPosition,
      previousGrade: pa.previousGrade,
      newGrade: pa.newGrade,
      previousSalary: pa.previousSalary ? Number(pa.previousSalary) : null,
      newSalary: pa.newSalary ? Number(pa.newSalary) : null,
      salaryIncrement: pa.salaryIncrement ? Number(pa.salaryIncrement) : null,
      approvedBy: pa.approvedBy,
      reason: pa.reason,
    }));

  const financeTransfers = emp.personnelActions
    .filter(
      (pa) =>
        pa.actionType === "TRANSFER_EMPLOYEE" ||
        pa.actionType === "BULK_TRANSFER" ||
        pa.fromProjectName ||
        pa.toProjectName
    )
    .map((pa) => ({
      id: pa.id,
      actionNumber: pa.actionNumber,
      title: pa.title,
      effectiveDate: pa.effectiveDate.toISOString(),
      fromProjectName: pa.fromProjectName,
      toProjectName: pa.toProjectName,
      fromLocation: pa.fromLocation,
      toLocation: pa.toLocation,
      transferAllowance: pa.transferAllowance ? Number(pa.transferAllowance) : 0,
      reason: pa.reason,
    }));

  const financeChanges = emp.personnelActions
    .filter((pa) => pa.actionType === "CHANGE_REQUEST")
    .map((pa) => ({
      id: pa.id,
      actionNumber: pa.actionNumber,
      title: pa.title,
      effectiveDate: pa.effectiveDate.toISOString(),
      changeField: pa.changeField,
      oldValue: pa.oldValue,
      newValue: pa.newValue,
      reason: pa.reason,
      approvedBy: pa.approvedBy,
    }));

  const financeDossierData: EmployeeFinanceDossierData = {
    id: emp.id,
    employeeCode: emp.employeeCode,
    firstName: emp.firstName,
    lastName: emp.lastName,
    nameAmharic: emp.nameAmharic,
    department: emp.department,
    departmentAmharic: deptRecord?.nameAmharic || undefined,
    division: divisionName,
    position: emp.position,
    positionAmharic: emp.positionAmharic,
    employmentType: emp.employmentType,
    status: emp.status,
    hireDate: emp.hireDate.toISOString(),
    basicSalary: basicSalaryNum,
    grade: emp.grade,
    scale: emp.scale,
    tinNumber: emp.tinNumber,
    pensionId: emp.pensionId,
    bankAccount: emp.bankAccount,
    emergencyContact: emp.emergencyContact,
    educationLevel: emp.educationLevel,
    fieldOfStudy: emp.fieldOfStudy,
    projectName: (emp as any).project?.name || null,
    projectCode: (emp as any).project?.code || null,
    projectLocation: (emp as any).project?.location || null,
    payrollRecords: emp.payrollRecords.map((pr) => ({
      id: pr.id,
      month: pr.month,
      year: pr.year,
      basicSalary: Number(pr.basicSalary),
      allowances: Number(pr.allowances),
      deductions: Number(pr.deductions),
      taxAmount: Number(pr.taxAmount),
      loanDeduction: Number(pr.loanDeduction || 0),
      netPay: Number(pr.netPay),
      status: pr.status,
    })),
    employeeLoans: emp.employeeLoans.map((l) => ({
      id: l.id,
      loanNo: l.loanNo,
      loanType: l.loanType,
      purpose: l.purpose,
      principalAmount: Number(l.principalAmount),
      monthlyInstallment: Number(l.monthlyInstallment),
      totalPaid: Number(l.totalPaid),
      outstandingBalance: Number(l.outstandingBalance),
      repaymentPeriod: l.repaymentPeriod,
      status: l.status,
      startMonth: l.startMonth,
      startYear: l.startYear,
      projectName: l.project?.name || null,
      repayments: l.repayments.map((rep) => ({
        id: rep.id,
        receiptNo: rep.repaymentNo,
        amount: Number(rep.amount),
        repaymentDate: rep.repaymentDate.toISOString(),
        repaymentType: rep.repaymentType,
      })),
    })),
    promotions: financePromotions,
    transfers: financeTransfers,
    changes: financeChanges,
    timesheetCount: emp.timesheets.length,
    leaveCount: emp.leaveRequests.length,
    disciplinaryCount: emp.disciplinaryCount,
    annualLeaveBalance: emp.annualLeaveRosters[0]?.totalEntitlementDays || 16,
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Top Breadcrumb Bar */}
      <div>
        <Link
          href="/hr/directory"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline mb-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Employee Directory
        </Link>
      </div>

      {/* Master Profile Hero Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <EmployeePhotoUploader
              employeeId={emp.id}
              employeeCode={emp.employeeCode}
              firstName={emp.firstName}
              lastName={emp.lastName}
              initialPhotoUrl={(emp as any).photoUrl}
              size="lg"
            />

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-black text-gray-900 dark:text-white">
                  {emp.firstName} {emp.lastName}
                </h1>
                {emp.nameAmharic && (
                  <span className="text-sm font-semibold text-gray-500 dark:text-gray-400">
                    ({emp.nameAmharic})
                  </span>
                )}
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300">
                  {emp.employeeCode}
                </span>
                <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                  {divisionName}
                </span>
                <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                  {emp.department} {deptRecord?.nameAmharic ? `(${deptRecord.nameAmharic})` : ""}
                </span>
              </div>

              <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
                <span className="font-bold text-gray-900 dark:text-white text-sm">
                  {emp.position} {emp.positionAmharic ? `(${emp.positionAmharic})` : ""}
                </span>
                <span>•</span>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-gray-800 dark:text-slate-200 font-mono font-bold">
                  <span>{emp.grade || "Unassigned"}</span>
                  <span>•</span>
                  <span className="text-emerald-600 dark:text-emerald-400">{emp.scale || "Step 1"}</span>
                </span>
                <span>•</span>
                <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300 font-bold">
                  <Scale className="w-3.5 h-3.5 text-emerald-600" /> Compa-Ratio: {compaRatio}%
                </span>
                <span>•</span>
                <span className="uppercase font-bold text-indigo-600 dark:text-indigo-400">
                  {emp.employmentType}
                </span>
                <span>•</span>
                <span>
                  Tenure:{" "}
                  <strong>
                    {tenureYears > 0 ? `${tenureYears} yrs ` : ""}
                    {tenureMonths} mos
                  </strong>
                </span>
              </div>
            </div>
          </div>

          {/* Action Modals Group */}
          <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
            <EmployeeStatusButton
              employeeId={emp.id}
              currentStatus={emp.status}
            />
            {emp.status !== "ACTIVE" && (
              <Link
                href={`/hr/actions?action=REHIRE&employeeId=${emp.id}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition"
              >
                <span>Rehire Employee (መልሶ መቅጠር)</span>
              </Link>
            )}
            <Link
              href={`/hr/letters?employeeId=${emp.id}&template=${emp.status !== "ACTIVE" ? "REHIRE" : "EXPERIENCE"}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-900 text-white shadow-xs transition"
            >
              <span>Official Letter</span>
            </Link>
            <EditEmployeeModal employee={modalData} />
            <DeleteEmployeeModal
              employeeId={emp.id}
              employeeCode={emp.employeeCode}
              employeeName={`${emp.firstName} ${emp.lastName}`}
              currentStatus={emp.status}
              redirectOnDelete={true}
            />
            <TransferEmployeeModal
              employeeId={emp.id}
              employeeName={`${emp.firstName} ${emp.lastName}`}
              currentDepartment={emp.department}
            />
            <DisciplinaryModal
              employeeId={emp.id}
              employeeName={`${emp.firstName} ${emp.lastName}`}
            />
          </div>
        </div>
      </div>

      {/* 4 Executive KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Basic Monthly Salary */}
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
              Basic Monthly Salary
            </span>
            <CreditCard className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 text-xl font-black font-mono text-emerald-600 dark:text-emerald-400">
            {basicSalaryNum.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-gray-500">
            <span>7% Pension: {(basicSalaryNum * 0.07).toFixed(2)} ETB</span>
            <TaxDrilldownModal
              basicSalary={basicSalaryNum}
              employeeName={`${emp.firstName} ${emp.lastName}`}
            />
          </div>
        </div>

        {/* KPI 2: Service Tenure */}
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
              Company Service
            </span>
            <Clock className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-gray-900 dark:text-white">
            {tenureYears} Yrs {tenureMonths} Mos
          </div>
          <div className="mt-2 text-xs text-gray-500">
            Hired on: {emp.hireDate.toISOString().split("T")[0]}
          </div>
        </div>

        {/* KPI 3: Leaves Logged */}
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
              Leave Applications
            </span>
            <Calendar className="w-5 h-5 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-amber-600 dark:text-amber-400">
            {emp.leaveRequests.length}{" "}
            <span className="text-xs font-normal text-gray-500">Requests</span>
          </div>
          <div className="mt-2 text-xs text-gray-500">
            {emp.leaveRequests.filter((l) => l.status === "APPROVED").length} Approved
          </div>
        </div>

        {/* KPI 4: Mobility & Governance */}
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
              Mobility & Conduct
            </span>
            <ShieldCheck className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-indigo-600 dark:text-indigo-400">
            {emp.transferCount} Transfers
          </div>
          <div className="mt-2 text-xs text-gray-500 flex items-center justify-between">
            <span>Disciplinary Sanctions:</span>
            <span
              className={`font-bold ${
                emp.disciplinaryCount > 0 ? "text-rose-600" : "text-emerald-600"
              }`}
            >
              {emp.disciplinaryCount}
            </span>
          </div>
        </div>
      </div>

      {/* Corporate Organizational Placement & Salary Scale Governance Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800 gap-2">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-purple-50 dark:bg-purple-900/40 text-purple-600 dark:text-purple-400">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                ተቋማዊ መዋቅርና የደመወዝ ስኬል ቁጥጥር (Corporate Organizational Placement &amp; Salary Scale Governance)
              </h3>
              <p className="text-[11px] text-gray-500">
                SAP SuccessFactors &amp; Workday HCM architecture standard: division hierarchy, canonical grade bracket, and compa-ratio alignment.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {compaRatio < 80 ? (
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
                Below Grade Floor (&lt;80%)
              </span>
            ) : compaRatio <= 95 ? (
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 border border-blue-300 dark:border-blue-700">
                Developing Band Placement (80-95%)
              </span>
            ) : compaRatio <= 105 ? (
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700">
                Optimal Midpoint Parity (96-105%)
              </span>
            ) : compaRatio <= 120 ? (
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 border border-purple-300 dark:border-purple-700">
                Senior / Merit Band (106-120%)
              </span>
            ) : (
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-700">
                Above Salary Cap (&gt;120%)
              </span>
            )}
          </div>
        </div>

        {/* 3-Tier Enterprise Organizational Breadcrumb Strip */}
        <div className="p-3.5 bg-gradient-to-r from-purple-50 via-indigo-50 to-blue-50 dark:from-purple-950/40 dark:via-indigo-950/30 dark:to-blue-950/30 rounded-xl border border-purple-200/60 dark:border-purple-800/40 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-bold text-[10px] uppercase tracking-wider text-purple-700 dark:text-purple-300">
            Hierarchy:
          </span>
          <span className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-purple-200 dark:border-purple-800 font-bold text-gray-900 dark:text-white">
            {divisionName}
          </span>
          <ChevronRight className="w-3.5 h-3.5 text-purple-400 shrink-0" />
          <span className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-purple-200 dark:border-purple-800 font-bold text-purple-700 dark:text-purple-300">
            {deptRecord?.code || "DEP"} • {emp.department} {deptRecord?.nameAmharic ? `(${deptRecord.nameAmharic})` : ""}
          </span>
          <ChevronRight className="w-3.5 h-3.5 text-purple-400 shrink-0" />
          <span className="px-2 py-0.5 rounded-md bg-purple-600 text-white font-bold">
            {emp.position} {emp.positionAmharic ? `(${emp.positionAmharic})` : ""}
          </span>
        </div>

        {/* Governance & Metadata Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 bg-gray-50 dark:bg-slate-800/50 rounded-xl border border-gray-100 dark:border-slate-800">
            <span className="text-gray-400 block text-[10px] uppercase font-bold">Cost Center</span>
            <span className="font-mono font-bold text-gray-900 dark:text-white mt-0.5 block">
              {deptRecord?.costCenterCode || "CC-CORP"}
            </span>
          </div>

          <div className="p-3 bg-gray-50 dark:bg-slate-800/50 rounded-xl border border-gray-100 dark:border-slate-800">
            <span className="text-gray-400 block text-[10px] uppercase font-bold">Reporting Officer / HOD</span>
            <span className="font-medium text-gray-900 dark:text-white mt-0.5 block truncate">
              {deptRecord?.headOfDepartment || "Director of HR & Operations"}
            </span>
          </div>

          <div className="p-3 bg-gray-50 dark:bg-slate-800/50 rounded-xl border border-gray-100 dark:border-slate-800">
            <span className="text-gray-400 block text-[10px] uppercase font-bold">Employment Basis</span>
            <span className="font-bold text-indigo-600 dark:text-indigo-400 mt-0.5 block uppercase">
              {emp.employmentType} Staff
            </span>
          </div>

          <div className="p-3 bg-gray-50 dark:bg-slate-800/50 rounded-xl border border-gray-100 dark:border-slate-800">
            <span className="text-gray-400 block text-[10px] uppercase font-bold">Statutory Probation</span>
            {isInProbation ? (
              <span className="font-semibold text-amber-600 dark:text-amber-400 mt-0.5 block">
                Probation Active (Art. 11 • 60 Working Days)
              </span>
            ) : (
              <span className="font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5 block">
                Confirmed (Art. 11)
              </span>
            )}
          </div>
        </div>

        {/* Salary Grade Scale Benchmark & Compa-Ratio Gauge */}
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-bold text-xs font-mono text-gray-900 dark:text-white">
                {emp.grade || "Canonical Grade"}
              </span>
              <span className="text-xs text-gray-600 dark:text-gray-300 ml-1.5">
                • {salaryGradeRecord?.name || "Official Construction Salary Band"}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-xs font-bold font-mono">
                {emp.scale || "Step 1"}
              </span>
              <span className="text-xs font-mono font-bold text-gray-700 dark:text-gray-300">
                Compa-Ratio: <strong className="text-emerald-600">{compaRatio}%</strong>
              </span>
            </div>
          </div>

          {/* Visual Range Meter Bar */}
          <div className="space-y-1.5 pt-1">
            <div className="relative w-full h-3 bg-gray-200 dark:bg-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-blue-500 via-emerald-500 via-amber-500 to-rose-500 rounded-full transition-all duration-300"
                style={{ width: `${rangeProgress}%` }}
              />
            </div>

            {/* Range Boundary Labels */}
            <div className="flex justify-between items-center text-[10px] font-mono text-gray-500 dark:text-gray-400">
              <div>
                <span className="text-gray-400 block">Min (Step 1)</span>
                <span className="font-bold text-gray-800 dark:text-gray-200">
                  {gradeMin.toLocaleString()} ETB
                </span>
              </div>
              <div className="text-center">
                <span className="text-gray-400 block">Midpoint (100% Compa)</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  {gradeMid.toLocaleString()} ETB
                </span>
              </div>
              <div className="text-right">
                <span className="text-gray-400 block">Max (Ceiling)</span>
                <span className="font-bold text-gray-800 dark:text-gray-200">
                  {gradeMax.toLocaleString()} ETB
                </span>
              </div>
            </div>
          </div>

          {/* Transport Allowance & MoREV Tax Status */}
          <div className="pt-2 border-t border-gray-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-gray-600 dark:text-gray-400 flex items-center gap-1.5">
              <BadgeCheck className="w-3.5 h-3.5 text-blue-600" />
              Statutory Transport Allowance: <strong>{gradeTransport.toLocaleString()} ETB</strong>
              <span className="text-[10px] text-emerald-600 font-semibold">(&le; 2,200 ETB Tax-Exempt)</span>
            </span>
            <span className="text-gray-500 dark:text-gray-400 font-mono text-[11px]">
              Actual Basic: <strong className="text-gray-900 dark:text-white">{basicSalaryNum.toLocaleString()} ETB</strong>
            </span>
          </div>
        </div>
      </div>

      {/* 2-Column Core Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card 1: Statutory Credentials & Commercial Banking */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-blue-600" />
              <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                Statutory & Banking Credentials
              </h3>
            </div>
            <span className="text-[11px] font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded">
              Verified
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 bg-gray-50 dark:bg-slate-800/50 rounded-xl">
              <span className="text-gray-400 block text-[10px] uppercase font-bold">
                MoREV TIN Number
              </span>
              <span className="font-mono font-bold text-gray-800 dark:text-white mt-0.5 block">
                {emp.tinNumber || "Not Registered"}
              </span>
            </div>

            <div className="p-3 bg-gray-50 dark:bg-slate-800/50 rounded-xl">
              <span className="text-gray-400 block text-[10px] uppercase font-bold">
                POEPA Pension ID
              </span>
              <span className="font-mono font-bold text-gray-800 dark:text-white mt-0.5 block">
                {emp.pensionId || "Not Registered"}
              </span>
            </div>

            <div className="col-span-2 p-3 bg-blue-50/50 dark:bg-blue-950/30 rounded-xl border border-blue-100 dark:border-blue-900">
              <span className="text-blue-600 dark:text-blue-400 block text-[10px] uppercase font-bold">
                Bank Disbursement Account
              </span>
              <span className="font-mono font-bold text-blue-950 dark:text-blue-200 text-sm mt-0.5 block">
                {emp.bankAccount || "No Account Registered"}
              </span>
            </div>

            <div className="col-span-2 p-3 bg-gray-50 dark:bg-slate-800/50 rounded-xl">
              <span className="text-gray-400 block text-[10px] uppercase font-bold">
                Emergency Contact & Next of Kin
              </span>
              <span className="font-medium text-gray-800 dark:text-white mt-0.5 block">
                {emp.emergencyContact || "No contact recorded"}
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: Academic Qualifications & Professional Training */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-indigo-600" />
              <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                Academic Qualifications & Training
              </h3>
            </div>
            <span className="text-[11px] font-bold text-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 px-2 py-0.5 rounded">
              {emp.trainingSessions.length} Certifications
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 bg-gray-50 dark:bg-slate-800/50 rounded-xl">
              <span className="text-gray-400 block text-[10px] uppercase font-bold">
                Highest Degree
              </span>
              <span className="font-bold text-gray-800 dark:text-white mt-0.5 block">
                {emp.educationLevel || "Not Documented"}
              </span>
            </div>

            <div className="p-3 bg-gray-50 dark:bg-slate-800/50 rounded-xl">
              <span className="text-gray-400 block text-[10px] uppercase font-bold">
                Field of Study
              </span>
              <span className="font-bold text-gray-800 dark:text-white mt-0.5 block">
                {emp.fieldOfStudy || "Not Documented"}
              </span>
            </div>
          </div>

          {/* Trainings Sub-list */}
          <div className="space-y-2 pt-2">
            <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block">
              Professional & Safety Training Courses
            </span>
            {emp.trainingSessions.length === 0 ? (
              <p className="text-xs text-gray-400 italic">No formal training records logged yet.</p>
            ) : (
              <div className="space-y-1.5 max-h-36 overflow-y-auto">
                {emp.trainingSessions.map((t) => (
                  <div
                    key={t.id}
                    className="p-2.5 rounded-lg bg-gray-50 dark:bg-slate-800/50 flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-bold text-gray-900 dark:text-white block">
                        {t.title}
                      </span>
                      <span className="text-[10px] text-gray-400">
                        Trainer: {t.trainer} • {t.durationHours} Hours
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-gray-500">
                      {t.date.toISOString().split("T")[0]}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Leave & Medical OSH History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Leave Requests */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-amber-600" />
              <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                Leave Administration History
              </h3>
            </div>
            <Link
              href="/hr/leave"
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              Apply Leave
            </Link>
          </div>

          {emp.leaveRequests.length === 0 ? (
            <p className="text-xs text-gray-400 italic py-4 text-center">
              No leave applications recorded for this employee.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs divide-y divide-gray-100 dark:divide-slate-800">
                <thead className="text-gray-400 uppercase text-[10px]">
                  <tr>
                    <th className="py-2 text-left">Type</th>
                    <th className="py-2 text-left">Duration</th>
                    <th className="py-2 text-left">Reason</th>
                    <th className="py-2 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {emp.leaveRequests.map((l) => (
                    <tr key={l.id}>
                      <td className="py-2 font-bold text-gray-900 dark:text-white">
                        {l.leaveType}
                      </td>
                      <td className="py-2 font-mono text-gray-500">
                        {l.startDate.toISOString().split("T")[0]} to{" "}
                        {l.endDate.toISOString().split("T")[0]}
                      </td>
                      <td className="py-2 text-gray-600 dark:text-gray-400 truncate max-w-xs">
                        {l.reason || "-"}
                      </td>
                      <td className="py-2 text-right">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            l.status === "APPROVED"
                              ? "bg-emerald-100 text-emerald-800"
                              : l.status === "REJECTED"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {l.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Medical & OSH Claims */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-rose-600" />
              <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                Occupational Health & Safety Claims
              </h3>
            </div>
            <Link
              href="/general-service/health"
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              Health Center
            </Link>
          </div>

          {emp.medicalClaims.length === 0 ? (
            <p className="text-xs text-gray-400 italic py-4 text-center">
              No OSH or medical reimbursement claims on file.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs divide-y divide-gray-100 dark:divide-slate-800">
                <thead className="text-gray-400 uppercase text-[10px]">
                  <tr>
                    <th className="py-2 text-left">Claim Type</th>
                    <th className="py-2 text-left">Facility</th>
                    <th className="py-2 text-right">Claimed</th>
                    <th className="py-2 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {emp.medicalClaims.map((c) => (
                    <tr key={c.id}>
                      <td className="py-2 font-bold text-gray-900 dark:text-white">
                        {c.claimType}
                      </td>
                      <td className="py-2 text-gray-500">
                        {c.facility.name}
                      </td>
                      <td className="py-2 text-right font-mono font-bold text-rose-600">
                        {Number(c.amountClaimed).toLocaleString()} ETB
                      </td>
                      <td className="py-2 text-right">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            c.status === "APPROVED"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {c.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Performance Appraisals & Model PR-01 Certificate Matrix */}
      <EmployeePerformanceCard
        employee={{
          id: emp.id,
          employeeCode: emp.employeeCode,
          firstName: emp.firstName,
          lastName: emp.lastName,
          nameAmharic: emp.nameAmharic,
          department: emp.department,
          departmentAmharic: emp.departmentAmharic,
          position: emp.position,
          positionAmharic: emp.positionAmharic,
          grade: emp.grade,
          hireDate: emp.hireDate.toISOString().split("T")[0],
          basicSalary: basicSalaryNum,
        }}
        reviews={emp.performanceReviews.map((r) => ({
          ...r,
          score: Number(r.score),
          qualityScore: r.qualityScore ? Number(r.qualityScore) : null,
          timelinessScore: r.timelinessScore ? Number(r.timelinessScore) : null,
          safetyScore: r.safetyScore ? Number(r.safetyScore) : null,
          leadershipScore: r.leadershipScore ? Number(r.leadershipScore) : null,
          resourceScore: r.resourceScore ? Number(r.resourceScore) : null,
          incrementPercent: r.incrementPercent ? Number(r.incrementPercent) : null,
          bonusAmount: r.bonusAmount ? Number(r.bonusAmount) : null,
          dateConducted: r.dateConducted.toISOString(),
        }))}
      />

      {/* Site Attendance & Statutory Overtime (Model TS-01) */}
      <EmployeeTimesheetCard
        employee={{
          id: emp.id,
          employeeCode: emp.employeeCode,
          firstName: emp.firstName,
          lastName: emp.lastName,
          nameAmharic: emp.nameAmharic,
          department: emp.department,
          departmentAmharic: emp.departmentAmharic,
          position: emp.position,
          positionAmharic: emp.positionAmharic,
          basicSalary: basicSalaryNum,
        }}
        timesheets={emp.timesheets.map((ts) => ({
          id: ts.id,
          timesheetNo: ts.timesheetNo,
          projectName: ts.project?.name || null,
          workLocation: ts.workLocation,
          month: ts.month,
          year: ts.year,
          periodName: ts.periodName,
          scheduledDays: ts.scheduledDays,
          daysPresent: ts.daysPresent,
          daysOnLeave: ts.daysOnLeave,
          daysAbsent: ts.daysAbsent,
          regularHours: Number(ts.regularHours),
          dayOtHours: Number(ts.dayOtHours),
          nightOtHours: Number(ts.nightOtHours),
          restDayOtHours: Number(ts.restDayOtHours),
          holidayOtHours: Number(ts.holidayOtHours),
          totalOtHours: Number(ts.totalOtHours),
          hourlyRate: Number(ts.hourlyRate),
          dayOtPay: Number(ts.dayOtPay),
          nightOtPay: Number(ts.nightOtPay),
          restDayOtPay: Number(ts.restDayOtPay),
          holidayOtPay: Number(ts.holidayOtPay),
          grossOtPay: Number(ts.grossOtPay),
          dutyDescription: ts.dutyDescription,
          timekeeperName: ts.timekeeperName,
          supervisorName: ts.supervisorName,
          remarks: ts.remarks,
          status: ts.status,
          syncedToPayroll: ts.syncedToPayroll,
          dateGenerated: ts.createdAt.toISOString(),
        }))}
      />

      {/* Statutory Disciplinary History & Orders (Model DC-01) */}
      <EmployeeDisciplineCard
        employee={{
          id: emp.id,
          employeeCode: emp.employeeCode,
          firstName: emp.firstName,
          lastName: emp.lastName,
          nameAmharic: emp.nameAmharic,
          department: emp.department,
          departmentAmharic: emp.departmentAmharic,
          position: emp.position,
          positionAmharic: emp.positionAmharic,
          basicSalary: basicSalaryNum,
          disciplinaryCount: emp.disciplinaryCount,
        }}
        disciplinaryRecords={emp.disciplinaryRecords.map((dr) => ({
          id: dr.id,
          recordNo: dr.recordNo,
          projectName: dr.project?.name || null,
          location: dr.location,
          incidentDate: dr.incidentDate.toISOString(),
          incidentDateEth: dr.incidentDateEth,
          offenseCategory: dr.offenseCategory,
          statutoryArticle: dr.statutoryArticle,
          offenseDetails: dr.offenseDetails,
          witnesses: dr.witnesses,
          employeeStatement: dr.employeeStatement,
          plea: dr.plea,
          sanctionType: dr.sanctionType,
          fineAmount: dr.fineAmount ? Number(dr.fineAmount) : null,
          suspensionDays: dr.suspensionDays,
          committeeChair: dr.committeeChair,
          unionRepName: dr.unionRepName,
          status: dr.status,
          hearingDate: dr.hearingDate ? dr.hearingDate.toISOString() : null,
          effectiveDate: dr.effectiveDate.toISOString(),
          appealDeadline: dr.appealDeadline ? dr.appealDeadline.toISOString() : null,
          createdAt: dr.createdAt.toISOString(),
        }))}
      />

      {/* Statutory Severance & Service Clearance (Model TC-01) */}
      <EmployeeClearanceCard
        employee={{
          id: emp.id,
          employeeCode: emp.employeeCode,
          firstName: emp.firstName,
          lastName: emp.lastName,
          nameAmharic: emp.nameAmharic,
          department: emp.department,
          departmentAmharic: emp.departmentAmharic,
          position: emp.position,
          positionAmharic: emp.positionAmharic,
          basicSalary: basicSalaryNum,
        }}
        clearanceRecords={emp.clearanceRecords.map((cr) => ({
          id: cr.id,
          clearanceNo: cr.clearanceNo,
          projectName: cr.project?.name || null,
          hireDate: cr.hireDateSnapshot.toISOString(),
          terminationDate: cr.terminationDate.toISOString(),
          terminationDateEth: cr.terminationDateEth,
          terminationType: cr.terminationType,
          reasonDescription: cr.reasonDescription,
          tenureYears: Number(cr.tenureYears),
          tenureMonths: cr.tenureMonths,
          dailyWage: Number(cr.dailyWage),
          severanceDays: Number(cr.severanceDays),
          severancePay: Number(cr.severancePay),
          unusedLeaveDays: Number(cr.unusedLeaveDays),
          unusedLeavePayout: Number(cr.unusedLeavePayout),
          noticePay: Number(cr.noticePay),
          grossTerminalBenefit: Number(cr.grossTerminalBenefit),
          deductions: Number(cr.deductions),
          netTerminalPay: Number(cr.netTerminalPay),
          siteToolsCleared: cr.siteToolsCleared,
          siteToolsOfficer: cr.siteToolsOfficer,
          storeInventoryCleared: cr.storeInventoryCleared,
          storeKeeperOfficer: cr.storeKeeperOfficer,
          fleetTransportCleared: cr.fleetTransportCleared,
          fleetOfficer: cr.fleetOfficer,
          financeSettled: cr.financeSettled,
          financeOfficer: cr.financeOfficer,
          itAccessRevoked: cr.itAccessRevoked,
          itOfficer: cr.itOfficer,
          securityPassReturned: cr.securityPassReturned,
          securityOfficer: cr.securityOfficer,
          jobSummary: cr.jobSummary,
          conductGrade: cr.conductGrade,
          certificateNotes: cr.certificateNotes,
          status: cr.status,
          disbursedAt: cr.disbursedAt ? cr.disbursedAt.toISOString() : null,
          approvedBy: cr.approvedBy,
          createdAt: cr.createdAt.toISOString(),
        }))}
      />

      {/* Occupational Safety & Health (OSH) Incidents (Model SAF-01) */}
      <EmployeeSafetyIncidentCard
        employee={{
          id: emp.id,
          employeeCode: emp.employeeCode,
          firstName: emp.firstName,
          lastName: emp.lastName,
          nameAmharic: emp.nameAmharic,
          department: emp.department,
          departmentAmharic: emp.departmentAmharic,
          position: emp.position,
          positionAmharic: emp.positionAmharic,
          basicSalary: basicSalaryNum,
        }}
        safetyIncidents={emp.safetyIncidents.map((si) => ({
          id: si.id,
          incidentNo: si.incidentNo,
          projectName: si.project?.name || null,
          incidentDate: si.incidentDate.toISOString(),
          incidentDateEth: si.incidentDateEth,
          timeOfDay: si.timeOfDay,
          exactLocation: si.exactLocation,
          shiftType: si.shiftType,
          severity: si.severity,
          injuryNature: si.injuryNature,
          bodyPartAffected: si.bodyPartAffected,
          incidentDescription: si.incidentDescription,
          immediateCauses: si.immediateCauses,
          rootCauses: si.rootCauses,
          correctiveActions: si.correctiveActions,
          preventativeMeasures: si.preventativeMeasures,
          treatingHospital: si.treatingHospital,
          attendingPhysician: si.attendingPhysician,
          medicalCertificateNo: si.medicalCertificateNo,
          disabilityPercentage: si.disabilityPercentage ? Number(si.disabilityPercentage) : null,
          lostWorkDays: si.lostWorkDays,
          estimatedCompensation: si.estimatedCompensation ? Number(si.estimatedCompensation) : null,
          molsaNotified: si.molsaNotified,
          molsaNoticeDate: si.molsaNoticeDate ? si.molsaNoticeDate.toISOString() : null,
          molsaReferenceNo: si.molsaReferenceNo,
          safetyOfficerName: si.safetyOfficerName,
          residentEngineerName: si.residentEngineerName,
          status: si.status,
          createdAt: si.createdAt.toISOString(),
        }))}
      />

      {/* Annual Leave Roster & Schedule (Model AL-01) */}
      <EmployeeLeaveRosterCard
        employee={{
          id: emp.id,
          employeeCode: emp.employeeCode,
          firstName: emp.firstName,
          lastName: emp.lastName,
          nameAmharic: emp.nameAmharic,
          department: emp.department,
          departmentAmharic: emp.departmentAmharic,
          position: emp.position,
          positionAmharic: emp.positionAmharic,
          basicSalary: basicSalaryNum,
        }}
        rosters={emp.annualLeaveRosters.map((al) => ({
          id: al.id,
          rosterNo: al.rosterNo,
          projectName: al.project?.name || null,
          calendarYear: al.calendarYear,
          calendarYearEth: al.calendarYearEth,
          hireDateSnapshot: al.hireDateSnapshot.toISOString(),
          tenureYears: al.tenureYears,
          baseStatutoryDays: al.baseStatutoryDays,
          serviceIncrementDays: al.serviceIncrementDays,
          statutoryDays: al.statutoryDays,
          carriedOverDays: al.carriedOverDays,
          totalEntitlementDays: al.totalEntitlementDays,
          staggeredBatch: al.staggeredBatch,
          scheduledStart: al.scheduledStart.toISOString(),
          scheduledEnd: al.scheduledEnd.toISOString(),
          scheduledDurationDays: al.scheduledDurationDays,
          reliefEmployeeId: al.reliefEmployeeId,
          reliefEmployeeName: al.reliefEmployeeName,
          handoverPlan: al.handoverPlan,
          isPostponed: al.isPostponed,
          postponementReason: al.postponementReason,
          postponementJustification: al.postponementJustification,
          postponedToDate: al.postponedToDate ? al.postponedToDate.toISOString() : null,
          postponementApprovedBy: al.postponementApprovedBy,
          consecutivePostponementYears: al.consecutivePostponementYears,
          status: al.status,
          supervisorName: al.supervisorName,
          hrApproverName: al.hrApproverName,
          remarks: al.remarks,
          createdAt: al.createdAt.toISOString(),
        }))}
      />

      {/* Official Letters & Statutory Communications */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-3 border-b border-gray-100 dark:border-slate-800">
          <div>
            <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <FileText className="w-5 h-5 text-blue-600" />
              Official Company Letters &amp; Contracts (የስራ ደብዳቤዎች)
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Official company letterhead letters, contract extensions, experience certificates, and legal labor notices.
            </p>
          </div>
          <Link
            href={`/hr/letters?employeeId=${emp.id}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Generate Official Letter (ደብዳቤ አዘጋጅ)</span>
          </Link>
        </div>

        {emp.officialLetters.length === 0 ? (
          <div className="p-6 text-center text-xs text-gray-400">
            <p>No official company letters issued to this employee yet.</p>
            <Link
              href={`/hr/letters?employeeId=${emp.id}`}
              className="mt-2 inline-block text-blue-600 font-semibold hover:underline"
            >
              + Create First Official Letter
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs text-left divide-y divide-gray-100 dark:divide-slate-800">
              <thead className="bg-gray-50 dark:bg-slate-950 text-gray-500 uppercase text-[10px] font-semibold">
                <tr>
                  <th className="py-2.5 px-3">Ref. No.</th>
                  <th className="py-2.5 px-3">Letter Subject (ጉዳዩ)</th>
                  <th className="py-2.5 px-3">Date (ቀን)</th>
                  <th className="py-2.5 px-3">Signatory</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {emp.officialLetters.map((l) => (
                  <tr key={l.id} className="hover:bg-gray-50/50">
                    <td className="py-2.5 px-3 font-mono font-bold text-blue-600">
                      {l.referenceNo}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-gray-900 dark:text-white max-w-sm truncate">
                      {l.subject}
                    </td>
                    <td className="py-2.5 px-3 text-gray-500">
                      {l.dateEt || formatDeterministicDate(l.date)}
                    </td>
                    <td className="py-2.5 px-3 text-gray-600 dark:text-gray-400">
                      {l.signatoryName}
                    </td>
                    <td className="py-2.5 px-3 text-right space-x-2">
                      <Link
                        href={`/hr/letters/${l.id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-semibold hover:bg-blue-100 text-[11px]"
                      >
                        <Printer className="w-3 h-3" />
                        View / Print
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Dedicated Finance & Statutory Payroll Profile Dossier */}
      <EmployeeFinanceProfileCard
        data={financeDossierData}
        companySetting={companySetting}
      />

      {/* Employee Loans, Advances & Deductions */}
      <EmployeeLoanCard
        employee={{
          id: emp.id,
          employeeCode: emp.employeeCode,
          firstName: emp.firstName,
          lastName: emp.lastName,
          nameAmharic: emp.nameAmharic,
          department: emp.department,
          departmentAmharic: deptRecord?.nameAmharic,
          position: emp.position,
          positionAmharic: emp.positionAmharic,
          basicSalary: basicSalaryNum,
          project: (emp as any).project ? { name: (emp as any).project.name } : null,
        }}
        loans={emp.employeeLoans.map((l) => ({
          id: l.id,
          loanNo: l.loanNo,
          employeeId: l.employeeId,
          projectId: l.projectId,
          project: l.project ? { name: l.project.name } : null,
          loanType: l.loanType as any,
          purpose: l.purpose,
          principalAmount: Number(l.principalAmount),
          repaymentPeriod: l.repaymentPeriod,
          monthlyInstallment: Number(l.monthlyInstallment),
          totalPaid: Number(l.totalPaid),
          outstandingBalance: Number(l.outstandingBalance),
          startMonth: l.startMonth,
          startYear: l.startYear,
          status: l.status as any,
          requestedAt: l.requestedAt.toISOString(),
          reviewedBy: l.reviewedBy,
          reviewedAt: l.reviewedAt ? l.reviewedAt.toISOString() : null,
          approvedBy: l.approvedBy,
          approvedAt: l.approvedAt ? l.approvedAt.toISOString() : null,
          rejectionReason: l.rejectionReason,
          disbursedBy: l.disbursedBy,
          disbursedAt: l.disbursedAt ? l.disbursedAt.toISOString() : null,
          disbursementMode: l.disbursementMode,
          disbursementRef: l.disbursementRef,
          disbursementAccount: l.disbursementAccount,
          postponedCount: l.postponedCount,
          suspensionReason: l.suspensionReason,
          installments: l.installments.map((inst) => ({
            id: inst.id,
            installmentNo: inst.installmentNo,
            month: inst.month,
            year: inst.year,
            scheduledAmount: Number(inst.scheduledAmount),
            paidAmount: Number(inst.paidAmount),
            status: inst.status,
            isPostponed: inst.isPostponed,
            postponedToMonth: inst.postponedToMonth,
            postponedToYear: inst.postponedToYear,
            postponementReason: inst.postponementReason,
            paidAt: inst.paidAt ? inst.paidAt.toISOString() : null,
          })),
          repayments: l.repayments.map((rep) => ({
            id: rep.id,
            repaymentNo: rep.repaymentNo,
            amount: Number(rep.amount),
            repaymentDate: rep.repaymentDate.toISOString(),
            repaymentType: rep.repaymentType,
            paymentReference: rep.paymentReference,
            month: rep.month,
            year: rep.year,
            recordedBy: rep.recordedBy,
            notes: rep.notes,
          })),
        }))}
        companySetting={companySetting}
      />

      {/* Field Missions & Non-Taxable Per Diem Controlling (ውሎ አበል ቁጥጥር • ሞዴል ፒዲ-01) */}
      <EmployeePerDiemCard
        employee={{
          id: emp.id,
          employeeCode: emp.employeeCode,
          firstName: emp.firstName,
          lastName: emp.lastName,
          nameAmharic: emp.nameAmharic,
          department: emp.department,
          departmentAmharic: deptRecord?.nameAmharic,
          position: emp.position,
          positionAmharic: emp.positionAmharic,
          basicSalary: basicSalaryNum,
          location: emp.location,
        }}
        claims={((emp as any).perDiemClaims || []).map((c: any) => ({
          id: c.id,
          claimNumber: c.claimNumber,
          projectId: c.projectId,
          project: c.project ? { name: c.project.name, code: c.project.code } : null,
          month: c.month,
          year: c.year,
          destination: c.destination,
          purpose: c.purpose,
          distanceKm: Number(c.distanceKm),
          departureDate: c.departureDate.toISOString(),
          returnDate: c.returnDate.toISOString(),
          totalDays: c.totalDays,
          dailyRate: Number(c.dailyRate),
          grossAmount: Number(c.grossAmount),
          accommodationProvided: c.accommodationProvided,
          controlMode: c.controlMode,
          nonTaxableAmount: Number(c.nonTaxableAmount),
          taxableExcessAmount: Number(c.taxableExcessAmount),
          isTaxExempt: c.isTaxExempt,
          complianceNote: c.complianceNote,
          settlementMethod: c.settlementMethod,
          status: c.status,
          approvedBy: c.approvedBy,
          approvedAt: c.approvedAt ? c.approvedAt.toISOString() : null,
          remarks: c.remarks,
          syncedToPayroll: c.syncedToPayroll,
          dateGenerated: c.createdAt.toISOString(),
        }))}
      />

      {/* Master Payroll & Compensation History */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-3 border-b border-gray-100 dark:border-slate-800">
          <div>
            <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-emerald-600" />
              Monthly Remuneration &amp; Payslip Audit Register
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Historical statutory tax withholding, POEPA 7% employee pension deductions, employee loan recoveries, and net salary disbursement.
            </p>
          </div>
          <Link
            href="/hr/payroll"
            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
          >
            Payroll Engine
          </Link>
        </div>

        {emp.payrollRecords.length === 0 ? (
          <p className="text-xs text-gray-400 italic py-6 text-center">
            No payroll runs logged for this employee yet. Generate monthly payroll in the Payroll module.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs text-left divide-y divide-gray-100 dark:divide-slate-800">
              <thead className="bg-gray-50 dark:bg-slate-950 text-gray-500 uppercase text-[10px] font-semibold">
                <tr>
                  <th className="py-3 px-4">Pay Period</th>
                  <th className="py-3 px-4 text-right">Basic Salary</th>
                  <th className="py-3 px-4 text-right">Allowances</th>
                  <th className="py-3 px-4 text-right text-rose-600">Income Tax</th>
                  <th className="py-3 px-4 text-right text-amber-600">Pension (7%)</th>
                  <th className="py-3 px-4 text-right text-purple-600">Loan Deductions</th>
                  <th className="py-3 px-4 text-right text-emerald-600 font-bold">Net Salary</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Official Payslip</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-gray-800 dark:text-gray-200">
                {emp.payrollRecords.map((pr) => {
                  const loanDeduction =
                    (pr as any).loanInstallments?.reduce(
                      (sum: number, inst: any) => sum + Number(inst.paidAmount || 0),
                      0
                    ) || 0;
                  const employeePension = Math.max(
                    0,
                    Math.round((Number(pr.deductions) - loanDeduction) * 100) / 100
                  );
                  return (
                    <tr key={pr.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="py-3 px-4 font-bold text-gray-900 dark:text-white">
                        Month {pr.month} / {pr.year}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-medium">
                        {Number(pr.basicSalary).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-gray-600 dark:text-gray-400">
                        {Number(pr.allowances).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-rose-600 dark:text-rose-400">
                        <div>{Number(pr.taxAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB</div>
                        <div className="mt-0.5">
                          <TaxDrilldownModal
                            basicSalary={Number(pr.basicSalary)}
                            allowances={Number(pr.allowances)}
                            employeeName={`${emp.firstName} ${emp.lastName}`}
                          />
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-amber-600 dark:text-amber-400">
                        {employeePension.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-purple-600 dark:text-purple-400">
                        {loanDeduction > 0 ? (
                          <span className="inline-flex items-center gap-1 font-bold">
                            {loanDeduction.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                          </span>
                        ) : (
                          <span className="text-gray-400 font-normal">-</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-black text-emerald-600 dark:text-emerald-400">
                        {Number(pr.netPay).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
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
                        <Link
                          href={`/hr/payroll/payslip/${pr.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900 hover:bg-blue-100 transition-colors"
                        >
                          <Printer className="w-3 h-3" />
                          Official Payslip
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

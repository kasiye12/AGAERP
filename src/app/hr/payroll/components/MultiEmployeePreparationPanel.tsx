"use client";

import React, { useState, useMemo, useTransition } from "react";
import { useRouter } from "next/navigation";
import ExcelJS from "exceljs";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  AlertTriangle,
  Building2,
  Calculator,
  Check,
  CheckCircle2,
  CheckSquare,
  Clock,
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  MapPin,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Square,
  Users,
  X,
} from "lucide-react";
import { SearchableSelect } from "@/components/common/SearchableSelect";
import { calculateUnifiedEthiopianPayroll } from "@/lib/ethiopianPayrollTax";
import { calculateStatutoryOvertime } from "@/lib/statutoryOvertime";
import { getEthiopianPayrollMonthName } from "@/lib/ethiopianCalendar";
import {
  PayrollCompanyInfo,
  PayrollPermissions,
  PayrollPreparationEmployee,
  PayrollProjectOption,
  formatEtb,
} from "../types";
import { batchSavePreparedPayrolls } from "../actions";

interface MultiEmployeePreparationPanelProps {
  month: number;
  year: number;
  employees: PayrollPreparationEmployee[];
  locations: string[];
  departments: string[];
  projects: PayrollProjectOption[];
  companyInfo?: PayrollCompanyInfo;
  permissions?: PayrollPermissions;
}

interface RowDraft {
  basicSalary: number;
  transportAllowance: number;
  otherAllowances: number;
  dayOtHours: number;
  nightOtHours: number;
  restDayOtHours: number;
  holidayOtHours: number;
  overtimePayOverride: number | null;
  absenceDays: number;
  absenceDeductionOverride: number | null;
  bonusAmount: number;
  otherDeductions: number;
  isDirty: boolean;
}

function buildInitialDraft(emp: PayrollPreparationEmployee): RowDraft {
  const rec = emp.existingRecord;
  if (rec) {
    const recTr =
      rec.transportAllowance !== undefined &&
      (rec.transportAllowance > 0 || (rec.otherAllowances ?? 0) > 0)
        ? rec.transportAllowance
        : Math.min(rec.allowances, 2200);
    const recOther =
      rec.otherAllowances !== undefined &&
      ((rec.transportAllowance ?? 0) > 0 || rec.otherAllowances > 0)
        ? rec.otherAllowances
        : Math.max(0, rec.allowances - recTr);

    return {
      basicSalary: rec.basicSalary,
      transportAllowance: recTr,
      otherAllowances: recOther,
      dayOtHours: rec.dayOtHours ?? 0,
      nightOtHours: rec.nightOtHours ?? 0,
      restDayOtHours: rec.restDayOtHours ?? 0,
      holidayOtHours: rec.holidayOtHours ?? 0,
      overtimePayOverride:
        (rec.overtimePay ?? 0) > 0 &&
        (rec.dayOtHours ?? 0) +
          (rec.nightOtHours ?? 0) +
          (rec.restDayOtHours ?? 0) +
          (rec.holidayOtHours ?? 0) ===
          0
          ? rec.overtimePay ?? 0
          : null,
      absenceDays: rec.absenceDays ?? 0,
      absenceDeductionOverride:
        (rec.absenceDeduction ?? 0) > 0 && (rec.absenceDays ?? 0) === 0
          ? rec.absenceDeduction ?? 0
          : null,
      bonusAmount: rec.bonusAmount ?? 0,
      otherDeductions: rec.otherDeductions ?? 0,
      isDirty: false,
    };
  }

  const ts = emp.approvedTimesheet;
  return {
    basicSalary: emp.masterBasicSalary,
    transportAllowance: emp.defaultTransportAllowance,
    otherAllowances: emp.defaultOtherAllowances,
    dayOtHours: ts?.dayOtHours ?? 0,
    nightOtHours: ts?.nightOtHours ?? 0,
    restDayOtHours: ts?.restDayOtHours ?? 0,
    holidayOtHours: ts?.holidayOtHours ?? 0,
    overtimePayOverride: null,
    absenceDays: ts?.daysAbsent ?? 0,
    absenceDeductionOverride: null,
    bonusAmount: 0,
    otherDeductions: 0,
    isDirty: false,
  };
}

function computeDraftPayroll(emp: PayrollPreparationEmployee, draft: RowDraft) {
  const totalOtHours =
    Math.round(
      (draft.dayOtHours + draft.nightOtHours + draft.restDayOtHours + draft.holidayOtHours) * 100
    ) / 100;

  const otCalc = calculateStatutoryOvertime(draft.basicSalary, {
    dayOtHours: draft.dayOtHours,
    nightOtHours: draft.nightOtHours,
    restDayOtHours: draft.restDayOtHours,
    holidayOtHours: draft.holidayOtHours,
  });

  const overtimePay =
    draft.overtimePayOverride !== null ? draft.overtimePayOverride : otCalc.grossOtPay;

  const absenceDeduction =
    draft.absenceDeductionOverride !== null
      ? draft.absenceDeductionOverride
      : Math.round(((draft.basicSalary / 26) * Math.max(0, draft.absenceDays)) * 100) / 100;

  const perDiemAllowance = emp.existingRecord
    ? emp.existingRecord.perDiemAllowance ?? 0
    : emp.approvedPerDiem.totalAmount;

  const loanDeduction = emp.existingRecord
    ? emp.existingRecord.loanDeduction ?? 0
    : emp.scheduledLoanDeduction;

  const totalAllowances =
    Math.round((draft.transportAllowance + draft.otherAllowances) * 100) / 100;

  const calc = calculateUnifiedEthiopianPayroll({
    basicSalary: draft.basicSalary,
    allowances: totalAllowances,
    transportAllowance: draft.transportAllowance,
    otherAllowances: draft.otherAllowances,
    overtimePay,
    bonusAmount: draft.bonusAmount,
    absenceDeduction,
    otherDeductions: draft.otherDeductions,
    perDiemAllowance,
    loanDeduction,
    dateOfBirth: emp.dateOfBirth,
    retirementAge: emp.retirementAge,
    isPensionExempt: emp.isPensionExempt,
    pensionExemptReason: emp.pensionExemptReason,
    hasOtherCompanyPension: emp.hasOtherCompanyPension,
    employeePensionRatePercent: emp.employeePensionRate,
    employerPensionRatePercent: emp.employerPensionRate,
  });

  // Validation checks for review before finalizing
  const issues: string[] = [];
  if (draft.basicSalary <= 0) issues.push("Basic Salary is 0 ETB");
  if (!emp.bankAccount) issues.push("Missing Bank Account");
  if (!emp.tinNumber) issues.push("Missing TIN Number");
  if (!calc.isPensionExempt && !emp.pensionId) issues.push("Missing POEPA Pension ID");
  if (calc.netPay <= 0) issues.push("Net Salary is <= 0");
  if (totalOtHours > 48) issues.push(`OT ${totalOtHours}h exceeds 48h/mo statutory guideline`);
  if (draft.absenceDays > 26) issues.push("Absent days exceed 26");

  return {
    totalOtHours,
    overtimePay,
    absenceDeduction,
    perDiemAllowance,
    loanDeduction,
    calc,
    issues,
  };
}

export function MultiEmployeePreparationPanel({
  month,
  year,
  employees,
  locations,
  departments,
  projects,
  companyInfo,
  permissions,
}: MultiEmployeePreparationPanelProps) {
  const canEdit = permissions ? permissions.canEdit : true;
  const canApprove = permissions ? permissions.canApprove : true;
  const canExport = permissions ? permissions.canExport : true;
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Filter States (Req 2 & 4)
  const [searchQuery, setSearchQuery] = useState("");
  const [locationFilter, setLocationFilter] = useState("ALL");
  const [departmentFilter, setDepartmentFilter] = useState("ALL");
  const [positionFilter, setPositionFilter] = useState("ALL");
  const [employmentStatusFilter, setEmploymentStatusFilter] = useState("ACTIVE");
  const [projectFilter, setProjectFilter] = useState("ALL");
  const [prepStateFilter, setPrepStateFilter] = useState("ALL");
  const [showIssuesOnly, setShowIssuesOnly] = useState(false);

  // Per-employee editable preparation drafts
  const [draftsByEmpId, setDraftsByEmpId] = useState<Record<string, RowDraft>>(() => {
    const map: Record<string, RowDraft> = {};
    for (const emp of employees) {
      map[emp.employeeId] = buildInitialDraft(emp);
    }
    return map;
  });

  // Synchronize newly loaded period props when month/year changes
  React.useEffect(() => {
    const map: Record<string, RowDraft> = {};
    for (const emp of employees) {
      map[emp.employeeId] = buildInitialDraft(emp);
    }
    setDraftsByEmpId(map);
    setSelectedIds(new Set());
  }, [employees, month, year]);

  // Selection State (Req 5)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Bulk Adjustment Bar States
  const [bulkField, setBulkField] = useState<
    | "transportAllowance"
    | "otherAllowances"
    | "bonusAmount"
    | "dayOtHours"
    | "absenceDays"
    | "otherDeductions"
  >("bonusAmount");
  const [bulkValue, setBulkValue] = useState<string>("");

  // Active 4-tier OT Modal Employee
  const [otModalEmpId, setOtModalEmpId] = useState<string | null>(null);

  // Feedback Banner
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const positions = useMemo(
    () => Array.from(new Set(employees.map((e) => e.position))).sort(),
    [employees]
  );
  const allLocations = useMemo(
    () => Array.from(new Set([...locations, ...employees.map((e) => e.location)])).sort(),
    [locations, employees]
  );
  const allDepartments = useMemo(
    () => Array.from(new Set([...departments, ...employees.map((e) => e.department)])).sort(),
    [departments, employees]
  );

  // Enrich & filter employees
  const enrichedRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return employees
      .map((emp) => {
        const draft = draftsByEmpId[emp.employeeId] || buildInitialDraft(emp);
        const computed = computeDraftPayroll(emp, draft);
        const prepStatus = emp.existingRecord?.status || "UNPREPARED";
        return { emp, draft, computed, prepStatus };
      })
      .filter(({ emp, computed, prepStatus }) => {
        if (employmentStatusFilter !== "ALL" && emp.employmentStatus !== employmentStatusFilter) {
          return false;
        }
        if (locationFilter !== "ALL" && emp.location !== locationFilter) return false;
        if (departmentFilter !== "ALL" && emp.department !== departmentFilter) return false;
        if (positionFilter !== "ALL" && emp.position !== positionFilter) return false;
        if (projectFilter === "UNASSIGNED" && emp.projectId !== null) return false;
        if (
          projectFilter !== "ALL" &&
          projectFilter !== "UNASSIGNED" &&
          emp.projectId !== projectFilter
        ) {
          return false;
        }
        if (prepStateFilter !== "ALL" && prepStatus !== prepStateFilter) return false;
        if (showIssuesOnly && computed.issues.length === 0) return false;
        if (q) {
          const hit =
            emp.employeeName.toLowerCase().includes(q) ||
            emp.employeeCode.toLowerCase().includes(q) ||
            emp.department.toLowerCase().includes(q) ||
            emp.position.toLowerCase().includes(q) ||
            emp.location.toLowerCase().includes(q);
          if (!hit) return false;
        }
        return true;
      });
  }, [
    employees,
    draftsByEmpId,
    employmentStatusFilter,
    locationFilter,
    departmentFilter,
    positionFilter,
    projectFilter,
    prepStateFilter,
    showIssuesOnly,
    searchQuery,
  ]);

  const allVisibleSelected =
    enrichedRows.length > 0 &&
    enrichedRows.every(({ emp }) => selectedIds.has(emp.employeeId));

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      const next = new Set(selectedIds);
      enrichedRows.forEach(({ emp }) => next.delete(emp.employeeId));
      setSelectedIds(next);
    } else {
      const next = new Set(selectedIds);
      enrichedRows.forEach(({ emp }) => next.add(emp.employeeId));
      setSelectedIds(next);
    }
  };

  const toggleSelectOne = (employeeId: string) => {
    const next = new Set(selectedIds);
    if (next.has(employeeId)) next.delete(employeeId);
    else next.add(employeeId);
    setSelectedIds(next);
  };

  const updateDraft = (employeeId: string, patch: Partial<RowDraft>) => {
    setDraftsByEmpId((prev) => {
      const current = prev[employeeId];
      if (!current) return prev;
      return {
        ...prev,
        [employeeId]: {
          ...current,
          ...patch,
          isDirty: true,
        },
      };
    });
  };

  const handlePullApprovedTimesheets = () => {
    const targets =
      selectedIds.size > 0
        ? enrichedRows.filter((r) => selectedIds.has(r.emp.employeeId))
        : enrichedRows;

    let updated = 0;
    setDraftsByEmpId((prev) => {
      const next = { ...prev };
      for (const { emp } of targets) {
        if (emp.existingRecord?.status === "PAID") continue;
        const ts = emp.approvedTimesheet;
        if (!ts) continue;
        next[emp.employeeId] = {
          ...(next[emp.employeeId] || buildInitialDraft(emp)),
          dayOtHours: ts.dayOtHours,
          nightOtHours: ts.nightOtHours,
          restDayOtHours: ts.restDayOtHours,
          holidayOtHours: ts.holidayOtHours,
          overtimePayOverride: null,
          absenceDays: ts.daysAbsent,
          absenceDeductionOverride: null,
          isDirty: true,
        };
        updated++;
      }
      return next;
    });

    setFeedback({
      type: updated > 0 ? "ok" : "err",
      text:
        updated > 0
          ? `Loaded OT & Absenteeism from Approved Timesheets for ${updated} employee(s).`
          : "No approved timesheets found among the targeted unlocked employees.",
    });
  };

  const handleApplyBulkField = () => {
    const val = Math.max(0, parseFloat(bulkValue) || 0);
    const targets =
      selectedIds.size > 0
        ? enrichedRows.filter((r) => selectedIds.has(r.emp.employeeId))
        : enrichedRows;

    let count = 0;
    setDraftsByEmpId((prev) => {
      const next = { ...prev };
      for (const { emp } of targets) {
        if (emp.existingRecord?.status === "PAID") continue;
        const cur = next[emp.employeeId] || buildInitialDraft(emp);
        next[emp.employeeId] = {
          ...cur,
          [bulkField]: val,
          ...(bulkField === "dayOtHours" ? { overtimePayOverride: null } : {}),
          ...(bulkField === "absenceDays" ? { absenceDeductionOverride: null } : {}),
          isDirty: true,
        };
        count++;
      }
      return next;
    });
    setFeedback({
      type: "ok",
      text: `Applied ${bulkField} = ${val} across ${count} employee(s). Review and click Save to commit.`,
    });
  };

  const buildPayloadRows = (targetRows: typeof enrichedRows) =>
    targetRows
      .filter(({ emp }) => emp.existingRecord?.status !== "PAID")
      .map(({ emp, draft, computed }) => ({
        employeeId: emp.employeeId,
        basicSalary: draft.basicSalary,
        allowances: Math.round((draft.transportAllowance + draft.otherAllowances) * 100) / 100,
        transportAllowance: draft.transportAllowance,
        otherAllowances: draft.otherAllowances,
        overtimeHours: computed.totalOtHours,
        overtimePay: computed.overtimePay,
        dayOtHours: draft.dayOtHours,
        nightOtHours: draft.nightOtHours,
        restDayOtHours: draft.restDayOtHours,
        holidayOtHours: draft.holidayOtHours,
        absenceDays: draft.absenceDays,
        absenceDeduction: computed.absenceDeduction,
        bonusAmount: draft.bonusAmount,
        otherDeductions: draft.otherDeductions,
        perDiemAllowance: computed.perDiemAllowance,
        loanDeduction: computed.loanDeduction,
        isPensionExempt: emp.isPensionExempt,
        pensionExemptReason: emp.pensionExemptReason,
        employeePensionRate: emp.employeePensionRate,
        employerPensionRate: emp.employerPensionRate,
      }));

  const handleSaveBatch = (targetStatus: "DRAFT" | "APPROVED") => {
    const targets =
      selectedIds.size > 0
        ? enrichedRows.filter((r) => selectedIds.has(r.emp.employeeId))
        : enrichedRows;

    const payloadRows = buildPayloadRows(targets);
    if (!payloadRows.length) {
      setFeedback({
        type: "err",
        text: "No unlocked employees in selection/filter to process.",
      });
      return;
    }

    setFeedback(null);
    startTransition(async () => {
      const res = await batchSavePreparedPayrolls({
        month,
        year,
        rows: payloadRows,
        targetStatus,
      });
      if (res.success) {
        setFeedback({ type: "ok", text: res.message });
        router.refresh();
      } else {
        setFeedback({ type: "err", text: res.message });
      }
    });
  };

  const handleSaveSingleRow = (rowItem: (typeof enrichedRows)[number]) => {
    const payloadRows = buildPayloadRows([rowItem]);
    if (!payloadRows.length) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await batchSavePreparedPayrolls({
        month,
        year,
        rows: payloadRows,
        targetStatus:
          rowItem.prepStatus === "APPROVED" ? "APPROVED" : "DRAFT",
      });
      if (res.success) {
        setFeedback({
          type: "ok",
          text: `Saved payroll preparation for ${rowItem.emp.employeeName} (${rowItem.emp.employeeCode}).`,
        });
        router.refresh();
      } else {
        setFeedback({ type: "err", text: res.message });
      }
    });
  };

  // Summary KPIs over visible rows
  const totals = useMemo(() => {
    return enrichedRows.reduce(
      (acc, { emp, draft, computed }) => {
        acc.count += 1;
        if (selectedIds.has(emp.employeeId)) acc.selectedCount += 1;
        if (computed.issues.length > 0) acc.issueCount += 1;
        acc.basic += draft.basicSalary;
        acc.transportAllow += draft.transportAllowance;
        acc.otherAllow += draft.otherAllowances;
        acc.allowances += draft.transportAllowance + draft.otherAllowances;
        acc.overtimePay += computed.overtimePay;
        acc.bonus += draft.bonusAmount;
        acc.absenceDeduction += computed.absenceDeduction;
        acc.otherDeductions += draft.otherDeductions;
        acc.gross += computed.calc.grossEarnings;
        acc.incomeTax += computed.calc.incomeTax;
        acc.empPension += computed.calc.employeePension7;
        acc.orgPension += computed.calc.employerPension11;
        acc.loans += computed.loanDeduction;
        acc.totalDeductions += computed.calc.totalAllDeductions;
        acc.net += computed.calc.netPay;
        return acc;
      },
      {
        count: 0,
        selectedCount: 0,
        issueCount: 0,
        basic: 0,
        transportAllow: 0,
        otherAllow: 0,
        allowances: 0,
        overtimePay: 0,
        bonus: 0,
        absenceDeduction: 0,
        otherDeductions: 0,
        gross: 0,
        incomeTax: 0,
        empPension: 0,
        orgPension: 0,
        loans: 0,
        totalDeductions: 0,
        net: 0,
      }
    );
  }, [enrichedRows, selectedIds]);

  // Export Multi-Employee Payroll Report to Excel (.xlsx) (Req 8)
  const handleExportExcel = async () => {
    const wb = new ExcelJS.Workbook();
    wb.creator = companyInfo?.nameEn || "TNT Construction ERP";
    const ws = wb.addWorksheet("Payroll Preparation Sheet");

    ws.columns = [
      { header: "Employee ID", key: "code", width: 14 },
      { header: "Employee Name", key: "name", width: 24 },
      { header: "Department", key: "dept", width: 24 },
      { header: "Branch / Location", key: "loc", width: 26 },
      { header: "Job Position", key: "pos", width: 22 },
      { header: "Emp Status", key: "empStatus", width: 12 },
      { header: "Payroll Status", key: "payStatus", width: 14 },
      { header: "Basic Salary", key: "basic", width: 15 },
      { header: "Transport Allow. (Non-Taxable)", key: "transportAllow", width: 22 },
      { header: "Prof. / Other Allow. (Taxable)", key: "otherAllow", width: 22 },
      { header: "OT Hours", key: "otHours", width: 11 },
      { header: "Overtime Pay", key: "otPay", width: 14 },
      { header: "Bonuses", key: "bonus", width: 13 },
      { header: "Gross Earnings", key: "gross", width: 16 },
      { header: "Absent Days", key: "absDays", width: 12 },
      { header: "Absence Ded.", key: "absDed", width: 14 },
      { header: "Income Tax", key: "tax", width: 14 },
      { header: "Emp Pension", key: "empPen", width: 14 },
      { header: "Co. Pension", key: "orgPen", width: 14 },
      { header: "Loan Ded.", key: "loan", width: 13 },
      { header: "Other Ded.", key: "otherDed", width: 13 },
      { header: "Total Deductions", key: "totDed", width: 16 },
      { header: "Net Salary (ETB)", key: "net", width: 17 },
      { header: "Validation Notes", key: "issues", width: 32 },
    ];

    const hdr = ws.getRow(1);
    hdr.font = { bold: true, color: { argb: "FFFFFFFF" } };
    hdr.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F172A" } };

    for (const { emp, draft, computed, prepStatus } of enrichedRows) {
      ws.addRow({
        code: emp.employeeCode,
        name: emp.employeeName,
        dept: emp.department,
        loc: emp.location,
        pos: emp.position,
        empStatus: emp.employmentStatus,
        payStatus: prepStatus,
        basic: draft.basicSalary,
        transportAllow: draft.transportAllowance,
        otherAllow: draft.otherAllowances,
        otHours: computed.totalOtHours,
        otPay: computed.overtimePay,
        bonus: draft.bonusAmount,
        gross: computed.calc.grossEarnings,
        absDays: draft.absenceDays,
        absDed: computed.absenceDeduction,
        tax: computed.calc.incomeTax,
        empPen: computed.calc.employeePension7,
        orgPen: computed.calc.employerPension11,
        loan: computed.loanDeduction,
        otherDed: draft.otherDeductions,
        totDed: computed.calc.totalAllDeductions,
        net: computed.calc.netPay,
        issues: computed.issues.length > 0 ? computed.issues.join("; ") : "OK",
      });
    }

    const totalRow = ws.addRow({
      code: "TOTAL",
      name: `${totals.count} Employees`,
      dept: departmentFilter === "ALL" ? "All Departments" : departmentFilter,
      loc: locationFilter === "ALL" ? "All Locations" : locationFilter,
      pos: "",
      empStatus: "",
      payStatus: "",
      basic: totals.basic,
      transportAllow: totals.transportAllow,
      otherAllow: totals.otherAllow,
      otHours: "",
      otPay: totals.overtimePay,
      bonus: totals.bonus,
      gross: totals.gross,
      absDays: "",
      absDed: totals.absenceDeduction,
      tax: totals.incomeTax,
      empPen: totals.empPension,
      orgPen: totals.orgPension,
      loan: totals.loans,
      otherDed: totals.otherDeductions,
      totDed: totals.totalDeductions,
      net: totals.net,
      issues: "",
    });
    totalRow.font = { bold: true };
    totalRow.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE2E8F0" } };

    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Payroll_Preparation_${getEthiopianPayrollMonthName(month)}_${year}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Export Multi-Employee Payroll Report to PDF (.pdf) (Req 8)
  const handleExportPdf = () => {
    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    const periodLabel = `${getEthiopianPayrollMonthName(month)} ${year} E.C.`;
    const compName = companyInfo?.nameEn || "TNT Construction & Trading";

    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text(compName, 14, 14);
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(
      `Multi-Employee Payroll Preparation & Calculation Sheet — Period: ${periodLabel}`,
      14,
      20
    );
    doc.setFontSize(8);
    doc.text(
      `Location: ${locationFilter} | Department: ${departmentFilter} | Position: ${positionFilter} | Status: ${employmentStatusFilter} | Staff: ${totals.count}`,
      14,
      25
    );

    autoTable(doc, {
      startY: 29,
      styles: { fontSize: 7, cellPadding: 1.8 },
      headStyles: { fillColor: [15, 23, 42], textColor: 255, fontStyle: "bold" },
      footStyles: { fillColor: [226, 232, 240], textColor: 15, fontStyle: "bold" },
      head: [
        [
          "ID",
          "Employee Name",
          "Location",
          "Department",
          "Basic",
          "Transport (Non-Tax)",
          "Prof/Other (Tax)",
          "OT Pay",
          "Bonus",
          "Gross",
          "Absent Ded",
          "Tax (PAYE)",
          "Pension",
          "Other/Loan",
          "Net Salary",
        ],
      ],
      body: enrichedRows.map(({ emp, draft, computed }) => [
        emp.employeeCode,
        emp.employeeName,
        emp.location,
        emp.department,
        formatEtb(draft.basicSalary),
        formatEtb(draft.transportAllowance),
        formatEtb(draft.otherAllowances),
        formatEtb(computed.overtimePay),
        formatEtb(draft.bonusAmount),
        formatEtb(computed.calc.grossEarnings),
        formatEtb(computed.absenceDeduction),
        formatEtb(computed.calc.incomeTax),
        computed.calc.isPensionExempt
          ? "Exempt"
          : formatEtb(computed.calc.employeePension7),
        formatEtb(computed.loanDeduction + draft.otherDeductions),
        formatEtb(computed.calc.netPay),
      ]),
      foot: [
        [
          "TOTAL",
          `${totals.count} Employees`,
          "",
          "",
          formatEtb(totals.basic),
          formatEtb(totals.transportAllow),
          formatEtb(totals.otherAllow),
          formatEtb(totals.overtimePay),
          formatEtb(totals.bonus),
          formatEtb(totals.gross),
          formatEtb(totals.absenceDeduction),
          formatEtb(totals.incomeTax),
          formatEtb(totals.empPension),
          formatEtb(totals.loans + totals.otherDeductions),
          formatEtb(totals.net),
        ],
      ],
    });

    doc.save(`Payroll_Preparation_${getEthiopianPayrollMonthName(month)}_${year}.pdf`);
  };

  const otModalData = otModalEmpId
    ? enrichedRows.find((r) => r.emp.employeeId === otModalEmpId) || null
    : null;

  return (
    <div className="space-y-4">
      {/* Header & Exports */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
              Ethiopian Standard Payroll Preparation
            </span>
            <span className="text-xs text-gray-500">
              Period: {getEthiopianPayrollMonthName(month)} {year} ዓ.ም
            </span>
            {permissions && (
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                  canEdit
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800"
                    : "bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700"
                }`}
              >
                {canEdit ? `Edit Mode (${permissions.roleName})` : `View Only (${permissions.roleName})`}
              </span>
            )}
          </div>
          <h2 className="text-lg font-black text-gray-900 dark:text-white">
            Multi-Employee Payroll Preparation, Review &amp; Bulk Processing
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Schedule &apos;A&apos; PAYE • Non-Taxable Transport Allowance • Taxable Professional/Other Allowance • 4-Tier Overtime (Proc. 1156/2019 Art. 68) • POEPA Pension (Age ≥60 Auto-Exempt).
          </p>
        </div>

        {canExport && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Export Excel (.xlsx)
            </button>
            <button
              type="button"
              onClick={handleExportPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-xs cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              Export PDF (.pdf)
            </button>
          </div>
        )}
      </div>

      {/* Multi-Criteria Employee Filter Panel (Req 2 & 4) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-gray-200 dark:border-slate-800 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">
              Search Employee Name / ID
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Name or EMP-..."
                className="w-full pl-8 pr-3 py-1.5 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">
              Branch / Work Location
            </label>
            <SearchableSelect
              size="sm"
              clearable={false}
              value={locationFilter}
              onChange={(v) => setLocationFilter(v || "ALL")}
              options={[
                { value: "ALL", label: `All Branches / Locations (${allLocations.length})` },
                ...allLocations.map((loc) => ({ value: loc, label: loc })),
              ]}
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">
              Department
            </label>
            <SearchableSelect
              size="sm"
              clearable={false}
              value={departmentFilter}
              onChange={(v) => setDepartmentFilter(v || "ALL")}
              options={[
                { value: "ALL", label: `All Departments (${allDepartments.length})` },
                ...allDepartments.map((d) => ({ value: d, label: d })),
              ]}
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">
              Job Position
            </label>
            <SearchableSelect
              size="sm"
              clearable={false}
              value={positionFilter}
              onChange={(v) => setPositionFilter(v || "ALL")}
              options={[
                { value: "ALL", label: `All Job Positions (${positions.length})` },
                ...positions.map((pos) => ({ value: pos, label: pos })),
              ]}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-gray-100 dark:border-slate-800 items-end">
          <div>
            <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">
              Employment Status
            </label>
            <SearchableSelect
              size="sm"
              clearable={false}
              value={employmentStatusFilter}
              onChange={(v) => setEmploymentStatusFilter(v || "ACTIVE")}
              options={[
                { value: "ACTIVE", label: "Active Employees Only" },
                { value: "ON_LEAVE", label: "On Leave" },
                { value: "TERMINATED", label: "Terminated" },
                { value: "ALL", label: "All Employment Statuses" },
              ]}
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">
              Project (Optional)
            </label>
            <SearchableSelect
              size="sm"
              clearable={false}
              value={projectFilter}
              onChange={(v) => setProjectFilter(v || "ALL")}
              options={[
                { value: "ALL", label: "All Projects & Head Office" },
                { value: "UNASSIGNED", label: "No Project (Branch/Overhead)" },
                ...projects.map((p) => ({ value: p.id, label: `${p.code} — ${p.name}` })),
              ]}
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">
              Preparation Status
            </label>
            <SearchableSelect
              size="sm"
              clearable={false}
              value={prepStateFilter}
              onChange={(v) => setPrepStateFilter(v || "ALL")}
              options={[
                { value: "ALL", label: "All Preparation States" },
                { value: "UNPREPARED", label: "Not Prepared Yet" },
                { value: "DRAFT", label: "Draft Saved" },
                { value: "APPROVED", label: "Approved" },
                { value: "PAID", label: "Paid (Locked)" },
              ]}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowIssuesOnly((v) => !v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer flex items-center gap-1.5 ${
                showIssuesOnly
                  ? "bg-amber-600 border-amber-600 text-white"
                  : "bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300"
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              Validation Flags ({totals.issueCount})
            </button>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setLocationFilter("ALL");
                setDepartmentFilter("ALL");
                setPositionFilter("ALL");
                setEmploymentStatusFilter("ACTIVE");
                setProjectFilter("ALL");
                setPrepStateFilter("ALL");
                setShowIssuesOnly(false);
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-slate-800 cursor-pointer flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* Live Totals & Review Summary Strip (Req 6 & 7) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800">
          <div className="text-[10px] font-bold uppercase text-gray-400">Filtered Staff</div>
          <div className="text-base font-black font-mono text-gray-900 dark:text-white">
            {totals.count}{" "}
            <span className="text-[11px] font-normal text-blue-600">
              ({totals.selectedCount} selected)
            </span>
          </div>
        </div>
        <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800">
          <div className="text-[10px] font-bold uppercase text-gray-400">Overtime + Bonus</div>
          <div className="text-base font-black font-mono text-blue-600">
            +{formatEtb(totals.overtimePay + totals.bonus)}
          </div>
        </div>
        <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800">
          <div className="text-[10px] font-bold uppercase text-gray-400">Absence + Other Ded.</div>
          <div className="text-base font-black font-mono text-rose-600">
            -{formatEtb(totals.absenceDeduction + totals.otherDeductions)}
          </div>
        </div>
        <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800">
          <div className="text-[10px] font-bold uppercase text-gray-400">Gross Earnings</div>
          <div className="text-base font-black font-mono text-gray-900 dark:text-white">
            {formatEtb(totals.gross)} ETB
          </div>
        </div>
        <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800">
          <div className="text-[10px] font-bold uppercase text-gray-400">Tax + Pension</div>
          <div className="text-base font-black font-mono text-amber-600">
            {formatEtb(totals.incomeTax + totals.empPension)} ETB
          </div>
        </div>
        <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900">
          <div className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
            Total Net Payable
          </div>
          <div className="text-base font-black font-mono text-emerald-700 dark:text-emerald-300">
            {formatEtb(totals.net)} ETB
          </div>
        </div>
      </div>

      {/* Bulk Processing & Quick Fill Action Toolbar (Permission-Gated) */}
      {canEdit ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-blue-200/80 dark:border-blue-900/50 shadow-xs flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={toggleSelectAllVisible}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-200 hover:bg-gray-200 cursor-pointer"
            >
              {allVisibleSelected ? (
                <CheckSquare className="w-3.5 h-3.5 text-blue-600" />
              ) : (
                <Square className="w-3.5 h-3.5" />
              )}
              {allVisibleSelected ? "Unselect Visible" : `Select All Visible (${enrichedRows.length})`}
            </button>

            <button
              type="button"
              onClick={handlePullApprovedTimesheets}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 hover:bg-amber-100 cursor-pointer"
            >
              <Clock className="w-3.5 h-3.5" />
              Load Approved Timesheets (OT &amp; Absent)
            </button>

            <div className="flex items-center gap-1.5 bg-gray-50 dark:bg-slate-800/70 p-1 rounded-lg border border-gray-200 dark:border-slate-700">
              <select
                value={bulkField}
                onChange={(e) => setBulkField(e.target.value as any)}
                className="text-xs bg-transparent px-2 py-1 font-semibold text-gray-700 dark:text-gray-200 focus:outline-none"
              >
                <option value="bonusAmount">Bonus (ETB - Taxable)</option>
                <option value="transportAllowance">Transport Allow. (Non-Taxable)</option>
                <option value="otherAllowances">Prof. / Other Allow. (Taxable)</option>
                <option value="dayOtHours">Day OT (1.25x hrs)</option>
                <option value="absenceDays">Absent Days</option>
                <option value="otherDeductions">Other Ded. (ETB)</option>
              </select>
              <input
                type="number"
                min="0"
                step="0.5"
                value={bulkValue}
                onChange={(e) => setBulkValue(e.target.value)}
                placeholder="Amount"
                className="w-24 px-2 py-1 text-xs font-mono border border-gray-300 dark:border-slate-600 rounded bg-white dark:bg-slate-900"
              />
              <button
                type="button"
                onClick={handleApplyBulkField}
                className="px-2.5 py-1 rounded bg-slate-800 text-white text-[11px] font-bold hover:bg-slate-700 cursor-pointer"
              >
                Apply to {selectedIds.size > 0 ? `${selectedIds.size} Sel.` : "Visible"}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isPending}
              onClick={() => handleSaveBatch("DRAFT")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-xs cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              Save &amp; Process Selected ({selectedIds.size > 0 ? selectedIds.size : enrichedRows.length})
            </button>
            {canApprove && (
              <button
                type="button"
                disabled={isPending}
                onClick={() => handleSaveBatch("APPROVED")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                Process &amp; Approve Selected
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-slate-500 shrink-0" />
            <span>
              <strong>View-Only Access ({permissions?.roleName || "Viewer"}):</strong> You can filter, inspect calculations, and export reports. Editing or approving payroll requires HR/Payroll Preparation or Approval permissions.
            </span>
          </div>
        </div>
      )}

      {feedback && (
        <div
          className={`p-3 rounded-xl border text-xs font-medium flex items-center justify-between ${
            feedback.type === "ok"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-200"
              : "bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-200"
          }`}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} className="cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Combined Preparation Spreadsheet Table (Req 1, 3, 5, 6, 7) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-[11px] text-left">
            <thead className="bg-gray-50 dark:bg-slate-800/80 text-[10px] font-bold uppercase text-gray-500 border-b border-gray-200 dark:border-slate-800">
              <tr>
                {canEdit && (
                  <th className="py-3 px-2.5 text-center w-8">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={toggleSelectAllVisible}
                      className="rounded border-gray-300 text-blue-600 cursor-pointer"
                    />
                  </th>
                )}
                <th className="py-3 px-3 min-w-[175px]">Employee / Branch / Role</th>
                <th className="py-3 px-2 text-right min-w-[95px]">Basic Salary</th>
                <th className="py-3 px-2 text-right min-w-[100px] text-emerald-700">
                  Transport Allow.
                  <span className="block text-[8px] font-semibold normal-case text-emerald-600">Non-Taxable</span>
                </th>
                <th className="py-3 px-2 text-right min-w-[105px]">
                  Prof. / Other Allow.
                  <span className="block text-[8px] font-semibold normal-case text-blue-600">Taxable</span>
                </th>
                <th className="py-3 px-2 text-right min-w-[115px]">Overtime (OT)</th>
                <th className="py-3 px-2 text-right min-w-[85px]">Bonuses</th>
                <th className="py-3 px-2 text-right min-w-[105px]">Absenteeism</th>
                <th className="py-3 px-2 text-right min-w-[85px]">Other Ded.</th>
                <th className="py-3 px-2 text-right">Tax / Pension</th>
                <th className="py-3 px-2 text-right font-bold text-emerald-600">Net Salary</th>
                <th className="py-3 px-2 text-center">Validation</th>
                {canEdit && <th className="py-3 px-3 text-right">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
              {enrichedRows.length === 0 ? (
                <tr>
                  <td colSpan={13} className="py-10 text-center text-gray-400 italic">
                    No employees matched the current search or filter criteria.
                  </td>
                </tr>
              ) : (
                enrichedRows.map((rowItem) => {
                  const { emp, draft, computed, prepStatus } = rowItem;
                  const locked = !canEdit || prepStatus === "PAID";
                  const checked = selectedIds.has(emp.employeeId);
                  return (
                    <tr
                      key={emp.employeeId}
                      className={`transition-colors ${
                        checked
                          ? "bg-blue-50/40 dark:bg-blue-950/20"
                          : "hover:bg-gray-50/60 dark:hover:bg-slate-800/30"
                      }`}
                    >
                      {canEdit && (
                        <td className="py-2.5 px-2.5 text-center">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleSelectOne(emp.employeeId)}
                            className="rounded border-gray-300 text-blue-600 cursor-pointer"
                          />
                        </td>
                      )}
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                          <span>{emp.employeeName}</span>
                          {draft.isDirty && (
                            <span className="text-[9px] px-1 py-0.2 rounded bg-blue-100 text-blue-700 font-bold">
                              Edited
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] font-mono text-gray-500">
                          {emp.employeeCode} • {emp.position}
                        </div>
                        <div className="text-[10px] text-gray-500 truncate max-w-[200px]">
                          {emp.location} • {emp.department}
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-right">
                        {locked ? (
                          <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
                            {formatEtb(draft.basicSalary)}
                          </span>
                        ) : (
                          <input
                            type="number"
                            min="0"
                            step="100"
                            value={draft.basicSalary}
                            onChange={(e) =>
                              updateDraft(emp.employeeId, {
                                basicSalary: Math.max(0, parseFloat(e.target.value) || 0),
                              })
                            }
                            className="w-24 px-1.5 py-1 text-right font-mono border border-gray-200 dark:border-slate-700 rounded bg-white dark:bg-slate-800"
                          />
                        )}
                      </td>
                      <td className="py-2.5 px-2 text-right">
                        {locked ? (
                          <span className="font-mono text-emerald-700 dark:text-emerald-300">
                            {formatEtb(draft.transportAllowance)}
                          </span>
                        ) : (
                          <input
                            type="number"
                            min="0"
                            step="50"
                            value={draft.transportAllowance}
                            onChange={(e) =>
                              updateDraft(emp.employeeId, {
                                transportAllowance: Math.max(0, parseFloat(e.target.value) || 0),
                              })
                            }
                            className="w-20 px-1.5 py-1 text-right font-mono border border-emerald-200 dark:border-emerald-800 rounded bg-emerald-50/40 dark:bg-emerald-950/20"
                            title="Transport Allowance (Non-Taxable)"
                          />
                        )}
                      </td>
                      <td className="py-2.5 px-2 text-right">
                        {locked ? (
                          <span className="font-mono text-gray-700 dark:text-gray-300">
                            {formatEtb(draft.otherAllowances)}
                          </span>
                        ) : (
                          <input
                            type="number"
                            min="0"
                            step="50"
                            value={draft.otherAllowances}
                            onChange={(e) =>
                              updateDraft(emp.employeeId, {
                                otherAllowances: Math.max(0, parseFloat(e.target.value) || 0),
                              })
                            }
                            className="w-20 px-1.5 py-1 text-right font-mono border border-gray-200 dark:border-slate-700 rounded bg-white dark:bg-slate-800"
                            title="Professional / Responsibility / Site / Other Allowance (Taxable)"
                          />
                        )}
                      </td>
                      <td className="py-2.5 px-2 text-right">
                        {locked ? (
                          <div className="font-mono text-amber-700 dark:text-amber-300">
                            <div>+{formatEtb(computed.overtimePay)}</div>
                            <div className="text-[9px] text-gray-500">{computed.totalOtHours} hrs</div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setOtModalEmpId(emp.employeeId)}
                            className="w-full text-right px-2 py-1 rounded border border-amber-200 dark:border-amber-800/60 bg-amber-50/50 dark:bg-amber-950/30 hover:bg-amber-100/70 cursor-pointer"
                            title="Configure 4-Tier Overtime Hours (1.25x / 1.5x / 2.0x / 2.5x)"
                          >
                            <div className="font-mono font-bold text-amber-800 dark:text-amber-300">
                              +{formatEtb(computed.overtimePay)}
                            </div>
                            <div className="text-[9px] font-mono text-gray-500">
                              {computed.totalOtHours} hrs • Edit Tiers
                            </div>
                          </button>
                        )}
                      </td>
                      <td className="py-2.5 px-2 text-right">
                        {locked ? (
                          <span className="font-mono text-gray-700 dark:text-gray-300">
                            {formatEtb(draft.bonusAmount)}
                          </span>
                        ) : (
                          <input
                            type="number"
                            min="0"
                            step="50"
                            value={draft.bonusAmount}
                            onChange={(e) =>
                              updateDraft(emp.employeeId, {
                                bonusAmount: Math.max(0, parseFloat(e.target.value) || 0),
                              })
                            }
                            className="w-20 px-1.5 py-1 text-right font-mono border border-gray-200 dark:border-slate-700 rounded bg-white dark:bg-slate-800"
                          />
                        )}
                      </td>
                      <td className="py-2.5 px-2 text-right">
                        <div className="flex flex-col items-end gap-0.5">
                          {locked ? (
                            <span className="text-[10px] font-mono text-gray-500">
                              {draft.absenceDays}d
                            </span>
                          ) : (
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                min="0"
                                max="26"
                                step="0.5"
                                value={draft.absenceDays}
                                onChange={(e) =>
                                  updateDraft(emp.employeeId, {
                                    absenceDays: Math.max(0, Math.min(30, parseFloat(e.target.value) || 0)),
                                    absenceDeductionOverride: null,
                                  })
                                }
                                className="w-14 px-1 py-0.5 text-right font-mono border border-rose-200 dark:border-rose-800 rounded bg-white dark:bg-slate-800"
                              />
                              <span className="text-[9px] text-gray-500">d</span>
                            </div>
                          )}
                          <div className="text-[10px] font-mono text-rose-600">
                            -{formatEtb(computed.absenceDeduction)}
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-right">
                        {locked ? (
                          <span className="font-mono text-gray-700 dark:text-gray-300">
                            {formatEtb(draft.otherDeductions)}
                          </span>
                        ) : (
                          <input
                            type="number"
                            min="0"
                            step="50"
                            value={draft.otherDeductions}
                            onChange={(e) =>
                              updateDraft(emp.employeeId, {
                                otherDeductions: Math.max(0, parseFloat(e.target.value) || 0),
                              })
                            }
                            className="w-20 px-1.5 py-1 text-right font-mono border border-gray-200 dark:border-slate-700 rounded bg-white dark:bg-slate-800"
                          />
                        )}
                        {computed.loanDeduction > 0 && (
                          <div className="text-[9px] font-mono text-purple-600">
                            +Loan {formatEtb(computed.loanDeduction)}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono">
                        <div className="text-rose-600">Tax: {formatEtb(computed.calc.incomeTax)}</div>
                        <div className="text-[10px] text-amber-600">
                          {computed.calc.isPensionExempt
                            ? emp.isRetirementReached
                              ? "Auto-Exempt (≥60)"
                              : "Pension Exempt"
                            : `Pen (${emp.employeePensionRate}%/${emp.employerPensionRate}%): ${formatEtb(
                                computed.calc.employeePension7
                              )}`}
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono">
                        <div className="font-black text-emerald-600 text-xs">
                          {formatEtb(computed.calc.netPay)}
                        </div>
                        <div className="text-[9px] text-gray-400">
                          Gross: {formatEtb(computed.calc.grossEarnings)}
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-center">
                        <div className="flex flex-col items-center gap-0.5">
                          <span
                            className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                              prepStatus === "PAID"
                                ? "bg-indigo-100 text-indigo-800"
                                : prepStatus === "APPROVED"
                                ? "bg-emerald-100 text-emerald-800"
                                : prepStatus === "DRAFT"
                                ? "bg-blue-100 text-blue-800"
                                : "bg-gray-100 text-gray-600"
                            }`}
                          >
                            {prepStatus}
                          </span>
                          {computed.issues.length > 0 ? (
                            <span
                              className="text-[9px] text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 cursor-help"
                              title={computed.issues.join(" • ")}
                            >
                              {computed.issues.length} Flag(s)
                            </span>
                          ) : (
                            <span className="text-[9px] text-emerald-600 font-semibold">Valid</span>
                          )}
                        </div>
                      </td>
                      {canEdit && (
                        <td className="py-2.5 px-3 text-right">
                          {prepStatus !== "PAID" ? (
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() => handleSaveSingleRow(rowItem)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 cursor-pointer disabled:opacity-50"
                            >
                              <Save className="w-3 h-3" />
                              Save
                            </button>
                          ) : (
                            <span className="text-[10px] text-gray-400">Locked</span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4-Tier Overtime Breakdown Modal (Model TS-01 / Proc. 1156/2019 Art. 68) */}
      {otModalData && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 border border-gray-200 dark:border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                  4-Tier Statutory Overtime — {otModalData.emp.employeeName}
                </h3>
                <p className="text-[11px] text-gray-500">
                  Hourly Rate: {formatEtb(otModalData.draft.basicSalary / 208)} ETB/hr (Basic / 208 hrs) • Labour Proc. 1156/2019 Art. 68
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOtModalEmpId(null)}
                className="text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">1. Day OT (06:00-22:00 • 1.25x)</label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={otModalData.draft.dayOtHours}
                  onChange={(e) =>
                    updateDraft(otModalData.emp.employeeId, {
                      dayOtHours: Math.max(0, parseFloat(e.target.value) || 0),
                      overtimePayOverride: null,
                    })
                  }
                  className="w-full px-3 py-2 font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">2. Night OT (22:00-06:00 • 1.50x)</label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={otModalData.draft.nightOtHours}
                  onChange={(e) =>
                    updateDraft(otModalData.emp.employeeId, {
                      nightOtHours: Math.max(0, parseFloat(e.target.value) || 0),
                      overtimePayOverride: null,
                    })
                  }
                  className="w-full px-3 py-2 font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">3. Rest Day / Sunday (2.00x)</label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={otModalData.draft.restDayOtHours}
                  onChange={(e) =>
                    updateDraft(otModalData.emp.employeeId, {
                      restDayOtHours: Math.max(0, parseFloat(e.target.value) || 0),
                      overtimePayOverride: null,
                    })
                  }
                  className="w-full px-3 py-2 font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">4. Public Holidays (2.50x)</label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={otModalData.draft.holidayOtHours}
                  onChange={(e) =>
                    updateDraft(otModalData.emp.employeeId, {
                      holidayOtHours: Math.max(0, parseFloat(e.target.value) || 0),
                      overtimePayOverride: null,
                    })
                  }
                  className="w-full px-3 py-2 font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                />
              </div>
            </div>

            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex items-center justify-between text-xs">
              <span>
                Calculated Gross Overtime ({otModalData.computed.totalOtHours} hrs):
              </span>
              <strong className="font-mono text-sm text-amber-800 dark:text-amber-300">
                +{formatEtb(otModalData.computed.overtimePay)} ETB
              </strong>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setOtModalEmpId(null)}
                className="px-4 py-2 rounded-lg text-xs font-bold bg-blue-600 text-white cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

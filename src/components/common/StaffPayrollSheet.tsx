"use client";

import React, { useState, useMemo, useEffect, useTransition } from "react";
import Image from "next/image";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import {
  Printer,
  Scale,
  Calculator,
  Download,
  Info,
  Calendar,
  Building2,
  CheckCircle2,
  FileSpreadsheet,
  HelpCircle,
  Plus,
  RotateCcw,
  Trash2,
  X,
  ShieldCheck,
  CheckCheck,
  Send,
  FileCheck,
  Edit,
} from "lucide-react";
import {
  computeEthiopianTax,
  TaxDrilldownModal,
  TaxScaleVersion,
} from "@/components/common/TaxDrilldownModal";
import {
  formatBilingualPayrollPeriod,
  ETHIOPIAN_PAYROLL_MONTHS,
  ETHIOPIAN_PAYROLL_YEARS,
} from "@/lib/ethiopianCalendar";
import { batchUpdatePayrollStatus, PayrollBatchStatus } from "@/app/hr/payroll/actions";
import { EditPayrollRecordModal } from "@/app/hr/payroll/PayrollModals";

export interface SheetPayrollRow {
  id?: string;
  employeeCode?: string;
  department?: string;
  no: number;
  name: string;
  basicSalary: number;
  workingDays: number;
  monthlyPay: number;
  transportationAllowance: number;
  ot: number;
  respoAllowance: number;
  perDiemAllowance?: number;
  nonTaxablePerDiem?: number;
  taxablePerDiemExcess?: number;
  taxableEarning: number;
  grossSalary: number;
  incomeTax: number;
  pensionEmployee7: number;
  pensionCompany11: number;
  loan: number;
  totalDeduction: number;
  netPay: number;
  signature: string;
  employmentType?: "PERMANENT" | "CONTRACT" | "DAILY_LABOR" | "CASUAL" | string;
  project?: string;
  location?: string;
  position?: string;
}

export interface StaffPayrollSheetProps {
  initialRows?: SheetPayrollRow[];
  currentMonth?: number;
  currentYear?: number;
  projectName?: string;
  batchStatus?: PayrollBatchStatus;
  availableProjects?: Array<{ id: string; name: string; code: string; location?: string | null }>;
  availableLocations?: string[];
  initialEmploymentType?: string;
  initialProject?: string;
  initialLocation?: string;
}

// Authentic Enterprise Sample Data from uploaded document & Project sites (Ambo University Teaching & Referral Hospital Project, Corridor Dev, Awash Bridge)
const ENTERPRISE_AMBO_SAMPLE_ROWS: SheetPayrollRow[] = [
  // 1. PERMANENT EMPLOYEES (ቋሚ ሠራተኞች)
  {
    no: 1,
    name: "Gashaw Debela Dawa",
    basicSalary: 85000.0,
    workingDays: 30.0,
    monthlyPay: 85000.0,
    transportationAllowance: 2200.0,
    ot: 0.0,
    respoAllowance: 3700.0,
    taxableEarning: 88700.0,
    grossSalary: 90900.0,
    incomeTax: 28995.0,
    pensionEmployee7: 5950.0,
    pensionCompany11: 9350.0,
    loan: 0.0,
    totalDeduction: 34945.0,
    netPay: 55955.0,
    signature: "G.D.",
    employmentType: "PERMANENT",
    position: "Senior Project Manager",
    project: "Ambo University Teaching & Referal Hospital Project",
    location: "Ambo University Referral Hospital Site",
  },
  {
    no: 2,
    name: "Kiros Gebremeskel",
    basicSalary: 46000.0,
    workingDays: 30.0,
    monthlyPay: 46000.0,
    transportationAllowance: 2200.0,
    ot: 0.0,
    respoAllowance: 4560.0,
    taxableEarning: 50560.0,
    grossSalary: 52760.0,
    incomeTax: 15646.0,
    pensionEmployee7: 3220.0,
    pensionCompany11: 5060.0,
    loan: 0.0,
    totalDeduction: 18866.0,
    netPay: 33894.0,
    signature: "K.G.",
    employmentType: "PERMANENT",
    position: "Senior Site Civil Engineer",
    project: "Ambo University Teaching & Referal Hospital Project",
    location: "Ambo University Referral Hospital Site",
  },
  {
    no: 3,
    name: "Tadesse Assefa Wolde",
    basicSalary: 85000.0,
    workingDays: 30.0,
    monthlyPay: 85000.0,
    transportationAllowance: 2200.0,
    ot: 0.0,
    respoAllowance: 10770.0,
    taxableEarning: 95770.0,
    grossSalary: 97970.0,
    incomeTax: 31469.5,
    pensionEmployee7: 5950.0,
    pensionCompany11: 9350.0,
    loan: 0.0,
    totalDeduction: 37419.5,
    netPay: 60550.5,
    signature: "T.A.",
    employmentType: "PERMANENT",
    position: "Senior Project Administrator",
    project: "Ambo University Teaching & Referal Hospital Project",
    location: "Ambo University Referral Hospital Site",
  },
  // 2. CONTRACT EMPLOYEES (ውል ሠራተኞች)
  {
    no: 4,
    name: "Getachew Tadesse Mengistu",
    basicSalary: 28000.0,
    workingDays: 30.0,
    monthlyPay: 28000.0,
    transportationAllowance: 2200.0,
    ot: 0.0,
    respoAllowance: 2500.0,
    taxableEarning: 30500.0,
    grossSalary: 32700.0,
    incomeTax: 8625.0,
    pensionEmployee7: 1960.0,
    pensionCompany11: 3080.0,
    loan: 0.0,
    totalDeduction: 10585.0,
    netPay: 22115.0,
    signature: "G.T.",
    employmentType: "CONTRACT",
    position: "Contract Site Surveyor",
    project: "Ambo University Teaching & Referal Hospital Project",
    location: "Ambo University Referral Hospital Site",
  },
  {
    no: 5,
    name: "Almaz Bekele Haile",
    basicSalary: 32000.0,
    workingDays: 30.0,
    monthlyPay: 32000.0,
    transportationAllowance: 2200.0,
    ot: 0.0,
    respoAllowance: 1800.0,
    taxableEarning: 33800.0,
    grossSalary: 36000.0,
    incomeTax: 9780.0,
    pensionEmployee7: 2240.0,
    pensionCompany11: 3520.0,
    loan: 0.0,
    totalDeduction: 12020.0,
    netPay: 23980.0,
    signature: "A.B.",
    employmentType: "CONTRACT",
    position: "Contract QA/QC Lead Inspector",
    project: "Addis Ababa Corridor Development – Megenagna Bus & Taxi Terminal",
    location: "Bole Road Expansion Corridor Project Site",
  },
  // 3. DAILY LABORERS & CASUAL WORKERS (የቀን ሠራተኞች)
  {
    no: 6,
    name: "Chala Tolera Gudeta",
    basicSalary: 9100.0,
    workingDays: 26.0,
    monthlyPay: 9100.0,
    transportationAllowance: 0.0,
    ot: 650.0,
    respoAllowance: 0.0,
    taxableEarning: 9750.0,
    grossSalary: 9750.0,
    incomeTax: 1872.5,
    pensionEmployee7: 0.0,
    pensionCompany11: 0.0,
    loan: 0.0,
    totalDeduction: 1872.5,
    netPay: 7877.5,
    signature: "C.T.",
    employmentType: "DAILY_LABOR",
    position: "Daily Concrete Finisher & Mason",
    project: "Ambo University Teaching & Referal Hospital Project",
    location: "Ambo University Referral Hospital Site",
  },
  {
    no: 7,
    name: "Teshome Abebe Deressa",
    basicSalary: 8320.0,
    workingDays: 26.0,
    monthlyPay: 8320.0,
    transportationAllowance: 0.0,
    ot: 0.0,
    respoAllowance: 0.0,
    taxableEarning: 8320.0,
    grossSalary: 8320.0,
    incomeTax: 1515.0,
    pensionEmployee7: 0.0,
    pensionCompany11: 0.0,
    loan: 0.0,
    totalDeduction: 1515.0,
    netPay: 6805.0,
    signature: "T.A.",
    employmentType: "DAILY_LABOR",
    position: "Daily Heavy Rebar Fabricator",
    project: "Awash Bridge Construction",
    location: "Awash River Basin Bridge Construction Site",
  },
  {
    no: 8,
    name: "Birhanu Legesse Gudeta",
    basicSalary: 7200.0,
    workingDays: 24.0,
    monthlyPay: 7200.0,
    transportationAllowance: 0.0,
    ot: 0.0,
    respoAllowance: 0.0,
    taxableEarning: 7200.0,
    grossSalary: 7200.0,
    incomeTax: 1235.0,
    pensionEmployee7: 0.0,
    pensionCompany11: 0.0,
    loan: 0.0,
    totalDeduction: 1235.0,
    netPay: 5965.0,
    signature: "B.L.",
    employmentType: "DAILY_LABOR",
    position: "Daily Excavation Site Assistant",
    project: "Ambo University Teaching & Referal Hospital Project",
    location: "Ambo University Referral Hospital Site",
  },
];

export function StaffPayrollSheet({
  initialRows,
  currentMonth = 5,
  currentYear = 2023,
  projectName = "Ambo University Teaching & Referal Hospital Project",
  batchStatus = "DRAFT",
  availableProjects,
  availableLocations,
  initialEmploymentType = "ALL",
  initialProject = "ALL",
  initialLocation = "ALL",
}: StaffPayrollSheetProps) {
  const companySettings = useCompanySettings();
  const [dataSource, setDataSource] = useState<"enterprise_sample" | "live_data">(
    initialRows && initialRows.length > 0 ? "live_data" : "enterprise_sample"
  );
  const [sampleRows, setSampleRows] = useState<SheetPayrollRow[]>(ENTERPRISE_AMBO_SAMPLE_ROWS);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [projectTitle, setProjectTitle] = useState(projectName);
  const [taxScale, setTaxScale] = useState<TaxScaleVersion>("CURRENT_2023");
  const [showTaxSchedule, setShowTaxSchedule] = useState(true);
  const [selectedDrilldown, setSelectedDrilldown] = useState<SheetPayrollRow | null>(null);
  const [editingSampleRow, setEditingSampleRow] = useState<SheetPayrollRow | null>(null);

  // Filter States: Employment Classification, Project, Location
  const [selectedEmploymentType, setSelectedEmploymentType] = useState<string>(initialEmploymentType);
  const [selectedProjectFilter, setSelectedProjectFilter] = useState<string>(initialProject);
  const [selectedLocationFilter, setSelectedLocationFilter] = useState<string>(initialLocation);

  // 5-Tier Batch Status Progression
  const [currentStatus, setCurrentStatus] = useState<PayrollBatchStatus>(batchStatus);
  const [isPendingStatus, startStatusTransition] = useTransition();

  useEffect(() => {
    if (batchStatus) {
      setCurrentStatus(batchStatus);
    }
  }, [batchStatus]);

  const handleStatusStep = (nextStatus: PayrollBatchStatus) => {
    if (dataSource === "live_data") {
      startStatusTransition(async () => {
        const res = await batchUpdatePayrollStatus(
          selectedMonth,
          selectedYear,
          nextStatus,
          nextStatus === "PAID"
        );
        if (res.success) {
          setCurrentStatus(nextStatus);
        } else {
          alert(res.message);
        }
      });
    } else {
      // In preview/sample mode, update locally
      setCurrentStatus(nextStatus);
    }
  };

  // Dynamic Add Staff State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newStaff, setNewStaff] = useState({
    name: "",
    basicSalary: 25000,
    workingDays: 30,
    transportationAllowance: 2200,
    ot: 0,
    respoAllowance: 3000,
    loan: 0,
    signature: "",
    employmentType: "PERMANENT",
    position: "Civil Site Engineer",
    project: projectName,
    location: "Ambo University Referral Hospital Site",
  });

  const baseRows = useMemo(() => {
    if (dataSource === "enterprise_sample" || !initialRows || initialRows.length === 0) {
      return sampleRows;
    }
    return initialRows;
  }, [dataSource, initialRows, sampleRows]);

  // Derived unique lists for Project and Location dropdowns
  const projectsList = useMemo(() => {
    if (availableProjects && availableProjects.length > 0) {
      return availableProjects.map((p) => p.name);
    }
    const fromRows = Array.from(new Set(baseRows.map((r) => r.project).filter(Boolean) as string[]));
    if (fromRows.length > 0) return fromRows;
    return [
      "Ambo University Teaching & Referal Hospital Project",
      "Addis Ababa Corridor Development – Megenagna Bus & Taxi Terminal",
      "Awash Bridge Construction",
      "Hawassa Industrial Park Internal Logistics & Drainage Infrastructure",
      "Jimma - Agaro Asphalt Concrete Road Rehabilitation",
      "Bole Road Expansion",
    ];
  }, [availableProjects, baseRows]);

  const locationsList = useMemo(() => {
    if (availableLocations && availableLocations.length > 0) {
      return availableLocations;
    }
    const fromRows = Array.from(new Set(baseRows.map((r) => r.location).filter(Boolean) as string[]));
    if (fromRows.length > 0) return fromRows;
    return [
      "Ambo University Referral Hospital Site",
      "Awash River Basin Bridge Construction Site",
      "Bole Road Expansion Corridor Project Site",
      "Kaliti Central Plant & Equipment Depot",
      "Corporate Head Office - Addis Ababa",
    ];
  }, [availableLocations, baseRows]);

  // Classification Headcounts
  const classificationCounts = useMemo(() => {
    const perm = baseRows.filter((r) => (r.employmentType || "PERMANENT").toUpperCase() === "PERMANENT").length;
    const cont = baseRows.filter((r) => (r.employmentType || "PERMANENT").toUpperCase() === "CONTRACT").length;
    const daily = baseRows.filter((r) => {
      const t = (r.employmentType || "PERMANENT").toUpperCase();
      return t === "DAILY_LABOR" || t === "CASUAL";
    }).length;
    return {
      all: baseRows.length,
      perm,
      cont,
      daily,
    };
  }, [baseRows]);

  // Filtered Rows for Official Sheet Presentation
  const filteredRows = useMemo(() => {
    return baseRows
      .filter((r) => {
        // 1. Employment Classification Filter
        if (selectedEmploymentType !== "ALL") {
          const empType = (r.employmentType || "PERMANENT").toUpperCase();
          if (selectedEmploymentType === "DAILY_LABOR") {
            if (empType !== "DAILY_LABOR" && empType !== "CASUAL") return false;
          } else if (empType !== selectedEmploymentType) {
            return false;
          }
        }

        // 2. Project Filter
        if (selectedProjectFilter !== "ALL") {
          if (!r.project || !r.project.toLowerCase().includes(selectedProjectFilter.toLowerCase())) {
            return false;
          }
        }

        // 3. Location Filter
        if (selectedLocationFilter !== "ALL") {
          if (!r.location || !r.location.toLowerCase().includes(selectedLocationFilter.toLowerCase())) {
            return false;
          }
        }

        return true;
      })
      .map((r, idx) => ({
        ...r,
        no: idx + 1, // Sequential numbering for official display and printing
      }));
  }, [baseRows, selectedEmploymentType, selectedProjectFilter, selectedLocationFilter]);

  // Recalculate row totals dynamically based on filteredRows
  const totals = useMemo(() => {
    return filteredRows.reduce(
      (acc, r) => ({
        basicSalary: acc.basicSalary + r.basicSalary,
        workingDays: 30.0,
        monthlyPay: acc.monthlyPay + r.monthlyPay,
        transportationAllowance: acc.transportationAllowance + r.transportationAllowance,
        ot: acc.ot + r.ot,
        respoAllowance: acc.respoAllowance + r.respoAllowance,
        perDiemAllowance: acc.perDiemAllowance + (r.perDiemAllowance || 0),
        taxableEarning: acc.taxableEarning + r.taxableEarning,
        grossSalary: acc.grossSalary + r.grossSalary,
        incomeTax: acc.incomeTax + r.incomeTax,
        pensionEmployee7: acc.pensionEmployee7 + r.pensionEmployee7,
        pensionCompany11: acc.pensionCompany11 + r.pensionCompany11,
        loan: acc.loan + r.loan,
        totalDeduction: acc.totalDeduction + r.totalDeduction,
        netPay: acc.netPay + r.netPay,
      }),
      {
        basicSalary: 0,
        workingDays: 30.0,
        monthlyPay: 0,
        transportationAllowance: 0,
        ot: 0,
        respoAllowance: 0,
        perDiemAllowance: 0,
        taxableEarning: 0,
        grossSalary: 0,
        incomeTax: 0,
        pensionEmployee7: 0,
        pensionCompany11: 0,
        loan: 0,
        totalDeduction: 0,
        netPay: 0,
      }
    );
  }, [filteredRows]);

  const periodInfo = useMemo(() => {
    return formatBilingualPayrollPeriod(selectedMonth, selectedYear);
  }, [selectedMonth, selectedYear]);

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  const handleAddStaff = (e: React.FormEvent) => {
    e.preventDefault();
    const monthlyPay = Math.round(((newStaff.basicSalary / 30) * newStaff.workingDays) * 100) / 100;
    const taxableEarning = monthlyPay + newStaff.respoAllowance + newStaff.ot;
    const grossSalary = taxableEarning + newStaff.transportationAllowance;
    const taxResult = computeEthiopianTax(taxableEarning, 0, 0, taxScale);
    const incomeTax = taxResult.incomeTax;
    const isExemptNew = newStaff.employmentType === "DAILY_LABOR" || (newStaff as any).isPensionExempt;
    const pensionEmployee7 = isExemptNew ? 0 : Math.round(newStaff.basicSalary * 0.07 * 100) / 100;
    const pensionCompany11 = isExemptNew ? 0 : Math.round(newStaff.basicSalary * 0.11 * 100) / 100;
    const totalDeduction = Math.round((incomeTax + pensionEmployee7 + newStaff.loan) * 100) / 100;
    const netPay = Math.round((grossSalary - totalDeduction) * 100) / 100;

    const initials = newStaff.signature || (newStaff.name ? newStaff.name.split(" ").map((w) => w[0]).join(".") : "S.M.");

    const newRow: SheetPayrollRow = {
      no: baseRows.length + 1,
      name: newStaff.name.trim() || `Staff Member #${baseRows.length + 1}`,
      basicSalary: newStaff.basicSalary,
      workingDays: newStaff.workingDays,
      monthlyPay,
      transportationAllowance: newStaff.transportationAllowance,
      ot: newStaff.ot,
      respoAllowance: newStaff.respoAllowance,
      taxableEarning,
      grossSalary,
      incomeTax,
      pensionEmployee7,
      pensionCompany11,
      loan: newStaff.loan,
      totalDeduction,
      netPay,
      signature: initials,
      employmentType: newStaff.employmentType,
      position: newStaff.position,
      project: newStaff.project,
      location: newStaff.location,
    };

    setSampleRows((prev) => [...prev, newRow]);
    setIsAddModalOpen(false);
    setNewStaff({
      name: "",
      basicSalary: 25000,
      workingDays: 30,
      transportationAllowance: 2200,
      ot: 0,
      respoAllowance: 3000,
      loan: 0,
      signature: "",
      employmentType: "PERMANENT",
      position: "Civil Site Engineer",
      project: projectTitle,
      location: "Ambo University Referral Hospital Site",
    });
  };

  const handleDeleteRow = (rowNo: number) => {
    setSampleRows((prev) => {
      const filtered = prev.filter((r) => r.no !== rowNo);
      return filtered.map((r, idx) => ({ ...r, no: idx + 1 }));
    });
  };

  const handleUpdateSampleRow = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingSampleRow) return;
    const form = new FormData(e.currentTarget);
    const basic = parseFloat(form.get("basicSalary") as string) || 0;
    const trans = parseFloat(form.get("transportationAllowance") as string) || 0;
    const ot = parseFloat(form.get("ot") as string) || 0;
    const respo = parseFloat(form.get("respoAllowance") as string) || 0;
    const workingDays = parseFloat(form.get("workingDays") as string) || 30;

    const monthlyPay = Math.round(((basic / 30) * workingDays) * 100) / 100;
    const taxableEarning = Math.round((monthlyPay + respo + ot + Math.max(0, trans - 2200)) * 100) / 100;
    const grossSalary = Math.round((monthlyPay + trans + ot + respo) * 100) / 100;
    const taxResult = computeEthiopianTax(taxableEarning, 0, 0, taxScale);
    const incomeTax = taxResult.incomeTax;
    const isExemptRow = editingSampleRow.pensionEmployee7 === 0 || editingSampleRow.employmentType === "DAILY_LABOR";
    const pensionEmp = isExemptRow ? 0 : Math.round(monthlyPay * 0.07 * 100) / 100;
    const pensionCo = isExemptRow ? 0 : Math.round(monthlyPay * 0.11 * 100) / 100;
    const loan = editingSampleRow.loan || 0;
    const totalDeduction = Math.round((incomeTax + pensionEmp + loan) * 100) / 100;
    const netPay = Math.round((grossSalary - totalDeduction) * 100) / 100;

    setSampleRows((prev) =>
      prev.map((r) =>
        r.no === editingSampleRow.no
          ? {
              ...r,
              basicSalary: basic,
              workingDays,
              monthlyPay,
              transportationAllowance: trans,
              ot,
              respoAllowance: respo,
              taxableEarning,
              grossSalary,
              incomeTax,
              pensionEmployee7: pensionEmp,
              pensionCompany11: pensionCo,
              totalDeduction,
              netPay,
            }
          : r
      )
    );
    setEditingSampleRow(null);
  };

  const handleResetSample = () => {
    setSampleRows(ENTERPRISE_AMBO_SAMPLE_ROWS);
  };

  const handleExportCSV = () => {
    const classificationTitle =
      selectedEmploymentType === "ALL"
        ? "All Staff (ጠቅላላ ሠራተኞች)"
        : selectedEmploymentType === "PERMANENT"
        ? "Permanent Staff (ቋሚ ሠራተኞች)"
        : selectedEmploymentType === "CONTRACT"
        ? "Contract Employees (ውል ሠራተኞች)"
        : "Daily Laborers (የቀን ሠራተኞች)";

    const effectiveProject =
      selectedProjectFilter !== "ALL"
        ? selectedProjectFilter
        : selectedLocationFilter !== "ALL"
        ? selectedLocationFilter
        : projectTitle;

    const metaLines = [
      `"Company Name:","${companySettings.companyNameAm} (${companySettings.companyNameEn})",,,,,,"Page №:","Page 1 of 1",,"Issue №:","1"`,
      `"Title:","STAFF EMPLOYEE PAYROLL FORM (ኦፊሴላዊ የደመወዝ ፎርም)"`,
      `"Project / Site:","${effectiveProject.replace(/"/g, '""')}${selectedLocationFilter !== "ALL" && selectedProjectFilter !== "ALL" ? " - " + selectedLocationFilter.replace(/"/g, '""') : ""}",,,,,"For the month of:","${periodInfo.ethiopianMonthAmharic} (${periodInfo.ethiopianMonthEnglish}) ${periodInfo.ethiopianYear} ዓ.ም"`,
      `"Classification:","${classificationTitle.replace(/"/g, '""')}",,,,,"Headcount:","${filteredRows.length} Staff (Filtered from ${baseRows.length})"`,
      ``,
      `"NO","Name","Role / Position","Classification","Basic Salary","Working Days","Monthly Pay","Transportation Allowance","OT","Respo. Allowance","Taxable Earning","Gross Salary","Income Tax","Pension From Employee (7%)","Pension From Company (11%)","Loan","Total Deduction","Net Pay","Signature"`,
    ];

    const dataLines = filteredRows.map((r) =>
      [
        r.no,
        `"${r.name.replace(/"/g, '""')}"`,
        `"${(r.position || "Staff").replace(/"/g, '""')}"`,
        `"${((r.employmentType || "PERMANENT") === "PERMANENT" ? "Permanent (ቋሚ)" : (r.employmentType || "PERMANENT") === "CONTRACT" ? "Contract (ውል)" : "Daily Labor (የቀን)").replace(/"/g, '""')}"`,
        r.basicSalary.toFixed(2),
        r.workingDays.toFixed(2),
        r.monthlyPay.toFixed(2),
        r.transportationAllowance.toFixed(2),
        r.ot.toFixed(2),
        r.respoAllowance.toFixed(2),
        r.taxableEarning.toFixed(2),
        r.grossSalary.toFixed(2),
        r.incomeTax.toFixed(2),
        r.pensionEmployee7.toFixed(2),
        r.pensionCompany11.toFixed(2),
        r.loan.toFixed(2),
        r.totalDeduction.toFixed(2),
        r.netPay.toFixed(2),
        `"${r.signature.replace(/"/g, '""')}"`,
      ].join(",")
    );

    const totalsLine = [
      `"Total diff. to be paid"`,
      `""`,
      `""`,
      `""`,
      totals.basicSalary.toFixed(2),
      totals.workingDays.toFixed(2),
      totals.monthlyPay.toFixed(2),
      totals.transportationAllowance.toFixed(2),
      `"-"`,
      totals.respoAllowance.toFixed(2),
      totals.taxableEarning.toFixed(2),
      totals.grossSalary.toFixed(2),
      totals.incomeTax.toFixed(2),
      totals.pensionEmployee7.toFixed(2),
      totals.pensionCompany11.toFixed(2),
      `"-"`,
      totals.totalDeduction.toFixed(2),
      totals.netPay.toFixed(2),
      `""`,
    ].join(",");

    const signatureLines = [
      ``,
      `"Corporate Approval Signatories:"`,
      `"Prepared By:","Hanna M.","Sign: ___________________","Date: ___________________"`,
      `"Checked By:","Menbere Fikadu","Sign: ___________________","Date: ___________________"`,
      `"Authorized By:","Samuel Amare","Sign: ___________________","Date: ___________________"`,
      `"Approved By:","Selam H/Michael","Sign: ___________________","Date: ___________________"`,
    ];

    const csvContent = "\uFEFF" + [...metaLines, ...dataLines, totalsLine, ...signatureLines].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `AGA_STAFF_EMPLOYEE_PAYROLL_${selectedYear}_${selectedMonth}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Non-Printing Interactive Toolbar */}
      <div className="no-print p-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                Official Company Form
              </span>
              <span className="text-xs text-gray-500 dark:text-gray-400">
                Issue №: 1 • Page 1 of 1
              </span>
            </div>
            <h2 className="text-xl font-black text-gray-900 dark:text-white mt-1">
              STAFF EMPLOYEE PAYROLL FORM (ኦፊሴላዊ የደመወዝ ፎርም)
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Calibri Excel-styled report with authentic statutory deductions, progressive tax schedule, and 4-tier approval block.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Data Source Switcher */}
            <div className="inline-flex rounded-xl p-1 bg-gray-100 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs">
              <button
                type="button"
                onClick={() => setDataSource("enterprise_sample")}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                  dataSource === "enterprise_sample"
                    ? "bg-blue-600 text-white shadow-xs"
                    : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                }`}
              >
                Ambo Project Sample ({sampleRows.length})
              </button>
              <button
                type="button"
                onClick={() => setDataSource("live_data")}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                  dataSource === "live_data"
                    ? "bg-blue-600 text-white shadow-xs"
                    : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                }`}
              >
                Active System Records ({initialRows?.length || 0})
              </button>
            </div>

            {/* Reset Sample Button */}
            {dataSource === "enterprise_sample" && sampleRows.length !== ENTERPRISE_AMBO_SAMPLE_ROWS.length && (
              <button
                type="button"
                onClick={handleResetSample}
                className="px-2.5 py-1.5 text-xs font-semibold rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700 flex items-center gap-1 cursor-pointer"
                title="Reset back to authentic 3 sample rows from May 2023 document"
              >
                <RotateCcw className="w-3.5 h-3.5 text-gray-500" />
                <span>Reset</span>
              </button>
            )}

            {/* Add Staff Row Button */}
            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="px-3 py-2 text-xs font-semibold rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900 text-blue-700 dark:text-blue-300 flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Plus className="w-3.5 h-3.5 text-blue-600" />
              <span>Add Staff Row</span>
            </button>

            {/* Toggle Tax Schedule View */}
            <button
              type="button"
              onClick={() => setShowTaxSchedule(!showTaxSchedule)}
              className="px-3 py-2 text-xs font-semibold rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 hover:bg-gray-100 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-200 flex items-center gap-1.5 cursor-pointer"
            >
              <Calculator className="w-3.5 h-3.5 text-blue-600" />
              <span>{showTaxSchedule ? "Hide Tax Tiers" : "Show Tax Tiers"}</span>
            </button>

            {/* Export Excel / CSV */}
            <button
              type="button"
              onClick={handleExportCSV}
              className="px-3.5 py-2 text-xs font-bold rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900 text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
              title="Download official CSV with Ethiopian headers, calculation formulas & signatures"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <span>Export Excel / CSV</span>
            </button>

            {/* Print Button */}
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print Form (A4 Landscape)</span>
            </button>
          </div>
        </div>

        {/* Project, Location, and Employment Classification Filters */}
        <div className="pt-3 border-t border-gray-100 dark:border-slate-800 space-y-3">
          {/* Classification Quick Filter Segmented Buttons */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300 mb-1">
                Filter by Employment Classification (የሠራተኛ ምድብ ማጣሪያ):
              </label>
              <div className="inline-flex flex-wrap rounded-xl p-1 bg-gray-100 dark:bg-slate-800 border border-gray-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setSelectedEmploymentType("ALL")}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    selectedEmploymentType === "ALL"
                      ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-xs"
                      : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                  }`}
                >
                  All Staff (ጠቅላላ) <span className="ml-1 opacity-70">({classificationCounts.all})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedEmploymentType("PERMANENT")}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    selectedEmploymentType === "PERMANENT"
                      ? "bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-xs"
                      : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                  }`}
                >
                  Permanent (ቋሚ) <span className="ml-1 opacity-70">({classificationCounts.perm})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedEmploymentType("CONTRACT")}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    selectedEmploymentType === "CONTRACT"
                      ? "bg-white dark:bg-slate-700 text-sky-600 dark:text-sky-400 shadow-xs"
                      : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                  }`}
                >
                  Contract (ውል) <span className="ml-1 opacity-70">({classificationCounts.cont})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedEmploymentType("DAILY_LABOR")}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    selectedEmploymentType === "DAILY_LABOR"
                      ? "bg-white dark:bg-slate-700 text-amber-600 dark:text-amber-400 shadow-xs"
                      : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                  }`}
                >
                  Daily Labor (የቀን ሠራተኛ) <span className="ml-1 opacity-70">({classificationCounts.daily})</span>
                </button>
              </div>
            </div>

            {/* Quick reset if filtered */}
            {(selectedEmploymentType !== "ALL" || selectedProjectFilter !== "ALL" || selectedLocationFilter !== "ALL") && (
              <button
                type="button"
                onClick={() => {
                  setSelectedEmploymentType("ALL");
                  setSelectedProjectFilter("ALL");
                  setSelectedLocationFilter("ALL");
                }}
                className="self-start sm:self-end px-2.5 py-1 text-[11px] font-semibold text-rose-600 hover:text-rose-700 bg-rose-50 dark:bg-rose-950/40 rounded-lg border border-rose-200 dark:border-rose-900 cursor-pointer flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                Reset Filters ({filteredRows.length}/{baseRows.length})
              </button>
            )}
          </div>

          {/* Project & Location Filter Dropdowns */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300 mb-1">
                Filter by Construction Project (የግንባታ ፕሮጀክት):
              </label>
              <select
                value={selectedProjectFilter}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedProjectFilter(val);
                  if (val !== "ALL") {
                    setProjectTitle(val);
                  }
                }}
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
              >
                <option value="ALL">All Projects (ሁሉም የግንባታ ፕሮጀክቶች)</option>
                {projectsList.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300 mb-1">
                Filter by Work Location / Site (የሥራ ቦታ / ሳይት):
              </label>
              <select
                value={selectedLocationFilter}
                onChange={(e) => setSelectedLocationFilter(e.target.value)}
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
              >
                <option value="ALL">All Work Locations (ሁሉም የሥራ ቦታዎች)</option>
                {locationsList.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Project & Period Settings Controls */}
        <div className="pt-3 border-t border-gray-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300 mb-1">
              Project Name (የፕሮጀክቱ ስም):
            </label>
            <input
              type="text"
              value={projectTitle}
              onChange={(e) => setProjectTitle(e.target.value)}
              className="w-full px-3 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300 mb-1">
              Month & Year (የክፍያ ወርና ዓ.ም):
            </label>
            <div className="flex items-center gap-2">
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                className="flex-1 px-2 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium cursor-pointer"
              >
                {ETHIOPIAN_PAYROLL_MONTHS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                className="w-28 px-2 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium cursor-pointer"
              >
                {ETHIOPIAN_PAYROLL_YEARS.map((y) => (
                  <option key={y.year} value={y.year}>
                    {y.year} ዓ.ም
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300 mb-1">
              Ethiopian Calendar Mapping:
            </label>
            <div className="px-3 py-1.5 text-xs rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 font-bold flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              <span>{periodInfo.fullBilingual}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 5-Tier Authentic Payroll Batch Approval & Workflow Stepper */}
      <div className="no-print p-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl shadow-xs space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-gray-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-blue-600" />
            <div>
              <h3 className="text-xs font-black uppercase tracking-wider text-gray-900 dark:text-white">
                Enterprise Batch Sign-off Workflow (የደመወዝ ማጽደቂያ ቅደም ተከተል)
              </h3>
              <p className="text-[11px] text-gray-500">
                Official 4-tier organizational signatory approval & CBE electronic disbursement release
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] uppercase font-bold text-gray-400">Current Status:</span>
            <span
              className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider ${
                currentStatus === "PAID"
                  ? "bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-800"
                  : currentStatus === "APPROVED"
                  ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800"
                  : currentStatus === "VERIFIED"
                  ? "bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-800"
                  : currentStatus === "CHECKED"
                  ? "bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-300 dark:border-blue-800"
                  : "bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-slate-700"
              }`}
            >
              {currentStatus === "PAID" && "PAID & GL POSTED (የተከፈለ)"}
              {currentStatus === "APPROVED" && "APPROVED (የጸደቀ)"}
              {currentStatus === "VERIFIED" && "VERIFIED (የተረጋገጠ)"}
              {currentStatus === "CHECKED" && "CHECKED (የተመረመረ)"}
              {currentStatus === "DRAFT" && "DRAFT (የተዘጋጀ)"}
            </span>
          </div>
        </div>

        {/* 5-Step Visual Pipeline */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {/* Step 1: Prepared */}
          <div
            className={`p-3 rounded-xl border text-xs transition-all ${
              currentStatus !== "DRAFT"
                ? "bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/50 text-emerald-950 dark:text-emerald-300"
                : "bg-blue-50/80 dark:bg-blue-950/40 border-blue-300 dark:border-blue-700 text-blue-950 dark:text-blue-200 ring-2 ring-blue-500/20"
            }`}
          >
            <div className="flex items-center justify-between font-bold mb-1">
              <span>1. Prepared (የተዘጋጀ)</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-[11px] font-semibold text-gray-800 dark:text-gray-200">Hanna M.</div>
            <div className="text-[10px] text-gray-500">Jr. HR Officer</div>
          </div>

          {/* Step 2: Checked */}
          <div
            className={`p-3 rounded-xl border text-xs transition-all ${
              currentStatus === "CHECKED" || currentStatus === "VERIFIED" || currentStatus === "APPROVED" || currentStatus === "PAID"
                ? currentStatus === "CHECKED"
                  ? "bg-blue-50/80 dark:bg-blue-950/40 border-blue-300 dark:border-blue-700 text-blue-950 dark:text-blue-200 ring-2 ring-blue-500/20"
                  : "bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/50 text-emerald-950 dark:text-emerald-300"
                : "bg-gray-50 dark:bg-slate-800/40 border-gray-200 dark:border-slate-800 text-gray-400"
            }`}
          >
            <div className="flex items-center justify-between font-bold mb-1">
              <span>2. Checked (የተመረመረ)</span>
              {currentStatus !== "DRAFT" ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              ) : (
                <span className="text-[10px] font-mono text-gray-400">Step 2</span>
              )}
            </div>
            <div className="text-[11px] font-semibold text-gray-800 dark:text-gray-200">Menbere Fikadu</div>
            <div className="text-[10px] text-gray-500">Sr. HR Officer</div>
          </div>

          {/* Step 3: Verified */}
          <div
            className={`p-3 rounded-xl border text-xs transition-all ${
              currentStatus === "VERIFIED" || currentStatus === "APPROVED" || currentStatus === "PAID"
                ? currentStatus === "VERIFIED"
                  ? "bg-amber-50/80 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-200 ring-2 ring-amber-500/20"
                  : "bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/50 text-emerald-950 dark:text-emerald-300"
                : "bg-gray-50 dark:bg-slate-800/40 border-gray-200 dark:border-slate-800 text-gray-400"
            }`}
          >
            <div className="flex items-center justify-between font-bold mb-1">
              <span>3. Verified (የተረጋገጠ)</span>
              {currentStatus === "VERIFIED" || currentStatus === "APPROVED" || currentStatus === "PAID" ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              ) : (
                <span className="text-[10px] font-mono text-gray-400">Step 3</span>
              )}
            </div>
            <div className="text-[11px] font-semibold text-gray-800 dark:text-gray-200">Samuel Amare</div>
            <div className="text-[10px] text-gray-500">Head, HR & Admin</div>
          </div>

          {/* Step 4: Approved */}
          <div
            className={`p-3 rounded-xl border text-xs transition-all ${
              currentStatus === "APPROVED" || currentStatus === "PAID"
                ? currentStatus === "APPROVED"
                  ? "bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-600 text-emerald-950 dark:text-emerald-200 ring-2 ring-emerald-500/20"
                  : "bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/50 text-emerald-950 dark:text-emerald-300"
                : "bg-gray-50 dark:bg-slate-800/40 border-gray-200 dark:border-slate-800 text-gray-400"
            }`}
          >
            <div className="flex items-center justify-between font-bold mb-1">
              <span>4. Approved (የጸደቀ)</span>
              {currentStatus === "APPROVED" || currentStatus === "PAID" ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              ) : (
                <span className="text-[10px] font-mono text-gray-400">Step 4</span>
              )}
            </div>
            <div className="text-[11px] font-semibold text-gray-800 dark:text-gray-200">Selam H/Michael</div>
            <div className="text-[10px] text-gray-500">General Manager</div>
          </div>

          {/* Step 5: Disbursed & GL Posted */}
          <div
            className={`p-3 rounded-xl border text-xs transition-all ${
              currentStatus === "PAID"
                ? "bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-400 dark:border-indigo-600 text-indigo-950 dark:text-indigo-200 ring-2 ring-indigo-500/20"
                : "bg-gray-50 dark:bg-slate-800/40 border-gray-200 dark:border-slate-800 text-gray-400"
            }`}
          >
            <div className="flex items-center justify-between font-bold mb-1">
              <span>5. Paid & Posted</span>
              {currentStatus === "PAID" ? (
                <CheckCheck className="w-4 h-4 text-indigo-600" />
              ) : (
                <span className="text-[10px] font-mono text-gray-400">Step 5</span>
              )}
            </div>
            <div className="text-[11px] font-semibold text-gray-800 dark:text-gray-200">Commercial Bank</div>
            <div className="text-[10px] text-gray-500">JV-PR Balanced Ledger</div>
          </div>
        </div>

        {/* Action Controls for Status Transition */}
        <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
            <Info className="w-4 h-4 text-blue-600 shrink-0" />
            <span>
              {currentStatus === "DRAFT" && "Draft prepared. Ready for internal audit by Sr. HR Officer."}
              {currentStatus === "CHECKED" && "Audited by Menbere Fikadu. Ready for Head of HR & Admin verification."}
              {currentStatus === "VERIFIED" && "Verified by Samuel Amare. Ready for final executive sign-off by General Manager."}
              {currentStatus === "APPROVED" && "Officially approved by Selam H/Michael. Ready for bank release and General Ledger posting."}
              {currentStatus === "PAID" && "Disbursed via Commercial Bank of Ethiopia. Balanced Journal Voucher posted to General Ledger."}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {currentStatus === "DRAFT" && (
              <button
                type="button"
                disabled={isPendingStatus}
                onClick={() => handleStatusStep("CHECKED")}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                {isPendingStatus ? "Processing..." : "Sign & Mark Checked (በከፍተኛ የሰው ኃይል ኦፊሰር የተመረመረ)"}
              </button>
            )}

            {currentStatus === "CHECKED" && (
              <>
                <button
                  type="button"
                  disabled={isPendingStatus}
                  onClick={() => handleStatusStep("DRAFT")}
                  className="px-3 py-1.5 text-xs text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white cursor-pointer"
                >
                  Revert to Draft
                </button>
                <button
                  type="button"
                  disabled={isPendingStatus}
                  onClick={() => handleStatusStep("VERIFIED")}
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <ShieldCheck className="w-4 h-4" />
                  {isPendingStatus ? "Processing..." : "Verify Batch (በመምሪያ ኃላፊ የተረጋገጠ)"}
                </button>
              </>
            )}

            {currentStatus === "VERIFIED" && (
              <>
                <button
                  type="button"
                  disabled={isPendingStatus}
                  onClick={() => handleStatusStep("CHECKED")}
                  className="px-3 py-1.5 text-xs text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white cursor-pointer"
                >
                  Revert to Checked
                </button>
                <button
                  type="button"
                  disabled={isPendingStatus}
                  onClick={() => handleStatusStep("APPROVED")}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <CheckCheck className="w-4 h-4" />
                  {isPendingStatus ? "Processing..." : "Executive GM Approval (በዋና ሥራ አስኪያጅ የጸደቀ)"}
                </button>
              </>
            )}

            {currentStatus === "APPROVED" && (
              <>
                <button
                  type="button"
                  disabled={isPendingStatus}
                  onClick={() => handleStatusStep("VERIFIED")}
                  className="px-3 py-1.5 text-xs text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white cursor-pointer"
                >
                  Revert to Verified
                </button>
                <button
                  type="button"
                  disabled={isPendingStatus}
                  onClick={() => handleStatusStep("PAID")}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  {isPendingStatus ? "Processing..." : "Disburse via CBE & Post GL (ክፍያ ፈጽም እና ቮውቸር መዝግብ)"}
                </button>
              </>
            )}

            {currentStatus === "PAID" && (
              <div className="flex items-center gap-2">
                <span className="px-3 py-1.5 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-bold text-xs border border-emerald-300 dark:border-emerald-800 flex items-center gap-1.5">
                  <CheckCheck className="w-4 h-4" />
                  Disbursed & Posted: JV-PR-{selectedYear}-{String(selectedMonth).padStart(2, "0")}
                </span>
                <button
                  type="button"
                  disabled={isPendingStatus}
                  onClick={() => handleStatusStep("APPROVED")}
                  className="px-2.5 py-1 text-[11px] text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 cursor-pointer"
                  title="Administrative override to reopen batch"
                >
                  Reopen
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tax Tiers Analysis Table (Excel Upper Table From Uploaded Document) */}
      {showTaxSchedule && (
        <div className="p-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl shadow-xs space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-gray-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Scale className="w-4 h-4 text-blue-600" />
              <h3 className="text-xs font-black uppercase tracking-wider text-gray-900 dark:text-white">
                Enterprise Statutory Tax Rate & Deduction Schedule
              </h3>
            </div>
            <span className="text-[11px] text-gray-500 font-mono">
              Formula: (Taxable Earning × Tax Rate) - Deduction Constant
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-gray-300 dark:border-slate-700 text-center text-xs font-mono">
              <thead className="bg-gray-100 dark:bg-slate-800 text-[11px] font-bold text-gray-700 dark:text-gray-300">
                <tr>
                  <th className="border border-gray-300 dark:border-slate-700 px-3 py-1.5">Tax Bracket (ETB)</th>
                  <th className="border border-gray-300 dark:border-slate-700 px-3 py-1.5">Rate</th>
                  <th className="border border-gray-300 dark:border-slate-700 px-3 py-1.5">Deduction Constant</th>
                  <th className="border border-gray-300 dark:border-slate-700 px-3 py-1.5">Example Basic</th>
                  <th className="border border-gray-300 dark:border-slate-700 px-3 py-1.5">Transport (Exempt)</th>
                  <th className="border border-gray-300 dark:border-slate-700 px-3 py-1.5">Per Diem (Exempt)</th>
                  <th className="border border-gray-300 dark:border-slate-700 px-3 py-1.5">Total Income</th>
                  <th className="border border-gray-300 dark:border-slate-700 px-3 py-1.5 text-rose-600 font-bold">Income Tax</th>
                  <th className="border border-gray-300 dark:border-slate-700 px-3 py-1.5 text-blue-600 font-bold">Pension (7%)</th>
                  <th className="border border-gray-300 dark:border-slate-700 px-3 py-1.5 text-emerald-600 font-bold">Net Pay</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-slate-800 text-[11px] text-gray-900 dark:text-gray-200">
                <tr>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1 font-bold">0 - 2,000</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1">0%</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1">0.00</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1">-</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1">-</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1">-</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1">-</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1 text-rose-600 font-bold">0.00</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1 text-blue-600 font-bold">-</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1 text-emerald-600 font-bold">-</td>
                </tr>
                <tr className="bg-blue-50/20 dark:bg-blue-950/10">
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1 font-bold">2,001 - 4,000</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1">15%</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1 font-bold text-blue-600">300.00</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1">3,003.00</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1">516.00</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1">-</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1">3,519.00</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1 text-rose-600 font-bold">150.45</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1 text-blue-600 font-bold">210.21</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1 text-emerald-600 font-bold">3,158.34</td>
                </tr>
                <tr>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1 font-bold">4,001 - 7,000</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1">20%</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1 font-bold text-blue-600">500.00</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1">4,800.00</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1">7,500.00</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1">-</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1">12,300.00</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1 text-rose-600 font-bold">460.00</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1 text-blue-600 font-bold">336.00</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1 text-emerald-600 font-bold">11,504.00</td>
                </tr>
                <tr className="bg-blue-50/20 dark:bg-blue-950/10">
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1 font-bold">7,001 - 10,000</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1">25%</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1 font-bold text-blue-600">850.00</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1">6,500.00</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1">115.00</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1">3,900.00</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1">10,515.00</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1 text-rose-600 font-bold">775.00</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1 text-blue-600 font-bold">455.00</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1 text-emerald-600 font-bold">9,285.00</td>
                </tr>
                <tr>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1 font-bold">10,001 - 14,000</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1">30%</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1 font-bold text-blue-600">1,350.00</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1">6,500.00</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1">7,500.00</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1">-</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1">14,000.00</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1 text-rose-600 font-bold">600.00</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1 text-blue-600 font-bold">455.00</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1 text-emerald-600 font-bold">12,945.00</td>
                </tr>
                <tr className="bg-amber-50/30 dark:bg-amber-950/10 font-bold">
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1">Above 14,001</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1">35%</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1 text-blue-600">2,050.00</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1">46,000.00</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1">1,820.00</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1">-</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1">47,820.00</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1 text-rose-600">14,050.00</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1 text-blue-600">3,220.00</td>
                  <td className="border border-gray-300 dark:border-slate-700 px-2 py-1 text-emerald-600">30,550.00</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* OFFICIAL EXCEL-STYLED STAFF EMPLOYEE PAYROLL FORM (PRINTABLE)             */}
      {/* ========================================================================= */}
      <div
        id="aga-official-payroll-form"
        className="bg-white text-black p-4 border border-black shadow-sm print:border-none print:shadow-none print:p-0"
        style={{
          fontFamily: 'Calibri, "Segoe UI", Arial, sans-serif',
          fontSize: "11px",
        }}
      >
        {/* Custom CSS for Excel-like hover comments and printing */}
        <style dangerouslySetInnerHTML={{ __html: `
          @media print {
            @page {
              size: A4 landscape;
              margin: 8mm;
            }
            body {
              font-family: Calibri, sans-serif !important;
              font-size: 9.5px !important;
              background: #fff !important;
              color: #000 !important;
            }
            .no-print {
              display: none !important;
            }
            #aga-official-payroll-form {
              border: none !important;
              box-shadow: none !important;
              padding: 0 !important;
              width: 100% !important;
            }
            table {
              border-collapse: collapse !important;
              width: 100% !important;
            }
            th, td {
              border: 1px solid #000 !important;
              padding: 2px 3px !important;
            }
          }
          .excel-cell-comment-wrap {
            position: relative;
          }
          .excel-comment-indicator {
            position: absolute;
            top: 0;
            right: 0;
            width: 0;
            height: 0;
            border-style: solid;
            border-width: 0 5px 5px 0;
            border-color: transparent red transparent transparent;
            cursor: help;
          }
          .excel-comment-box {
            display: none;
            position: absolute;
            bottom: 100%;
            right: 0;
            z-index: 50;
            width: 220px;
            background: #ffffe1;
            border: 1px solid #000;
            padding: 4px 6px;
            font-size: 10px;
            color: #000;
            box-shadow: 2px 2px 4px rgba(0,0,0,0.2);
            text-align: left;
            pointer-events: none;
          }
          .excel-cell-comment-wrap:hover .excel-comment-box {
            display: block;
          }
        ` }} />

        {/* Authentic Enterprise Master Header Box */}
        <div className="border border-black mb-1">
          <div className="grid grid-cols-12 border-b border-black">
            {/* Logo Section */}
            <div className="col-span-2 border-r border-black flex items-center justify-center p-2 bg-gray-50/50">
              <CompanyLogo size={56} className="mx-auto" />
            </div>

            {/* Corporate Name Section */}
            <div className="col-span-8 border-r border-black p-2 text-center flex flex-col justify-center">
              <div className="text-[10px] text-gray-600 font-sans tracking-wide">
                Company Name:
              </div>
              <div className="text-base font-bold tracking-wide" style={{ fontFamily: "Nyala, Calibri, sans-serif" }}>
                {companySettings.companyNameAm}
              </div>
              <div className="text-sm font-extrabold tracking-wider">
                {companySettings.companyNameEn}
              </div>
            </div>

            {/* Document Indexing Info */}
            <div className="col-span-2 p-2 flex flex-col justify-between text-[10px] font-sans">
              <div className="text-right font-medium">Page №: Page 1 of 1</div>
              <div className="text-right font-bold">Issue №: 1</div>
            </div>
          </div>

          {/* Form Title Row */}
          <div className="py-1 px-4 text-center border-b border-black bg-gray-100 font-extrabold text-sm uppercase tracking-wider">
            STAFF EMPLOYEE PAYROLL FORM
          </div>

          {/* Project & Month Meta Row */}
          <div className="grid grid-cols-12 text-xs border-b border-black">
            <div className="col-span-7 p-1.5 border-r border-black flex items-center gap-2">
              <span className="font-bold">Project / Location:</span>
              <span className="font-semibold italic text-blue-900 print:text-black truncate">
                {selectedProjectFilter !== "ALL"
                  ? selectedProjectFilter
                  : selectedLocationFilter !== "ALL"
                  ? selectedLocationFilter
                  : projectTitle}
                {selectedLocationFilter !== "ALL" && selectedProjectFilter !== "ALL"
                  ? ` (${selectedLocationFilter})`
                  : ""}
              </span>
            </div>
            <div className="col-span-5 p-1.5 flex items-center gap-2">
              <span className="font-bold">For the month of:</span>
              <span className="font-bold uppercase text-red-900 print:text-black">
                {periodInfo.ethiopianMonthAmharic} ({periodInfo.ethiopianMonthEnglish}) {periodInfo.ethiopianYear} ዓ.ም
              </span>
            </div>
          </div>
          <div className="grid grid-cols-12 text-xs bg-gray-50/70">
            <div className="col-span-7 p-1.5 border-r border-black flex items-center gap-2">
              <span className="font-bold">Employment Classification:</span>
              <span className="font-black text-indigo-950 print:text-black">
                {selectedEmploymentType === "ALL" && "All Classifications (ጠቅላላ ሠራተኞች - ቋሚ፣ ውል እና የቀን)"}
                {selectedEmploymentType === "PERMANENT" && "Permanent Employees (ቋሚ ሠራተኞች - POEPA Pensionable)"}
                {selectedEmploymentType === "CONTRACT" && "Contract Staff (የውል ሠራተኞች - Specified Duration / Fixed Term)"}
                {selectedEmploymentType === "DAILY_LABOR" && "Daily Laborers & Casual Workers (የቀንና ጊዜያዊ ሠራተኞች)"}
              </span>
            </div>
            <div className="col-span-5 p-1.5 flex items-center justify-between text-[11px]">
              <div>
                <span className="font-bold">Sheet Headcount:</span>{" "}
                <span className="font-mono font-bold text-blue-700 print:text-black">
                  {filteredRows.length} Staff
                </span>{" "}
                <span className="text-gray-500 print:hidden text-[10px]">
                  (out of {baseRows.length} total)
                </span>
              </div>
              <div className="text-[10px] text-gray-500 font-mono">
                Currency: <span className="font-bold text-gray-800 print:text-black">ETB (የኢትዮጵያ ብር)</span>
              </div>
            </div>
          </div>
        </div>

        {/* 17-Column Staff Payroll Data Table */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse border border-black text-[10.5px]">
            <thead>
              <tr className="bg-gray-100 font-bold text-center border-b border-black">
                <th className="border border-black px-1.5 py-1 w-8">NO</th>
                <th className="border border-black px-2 py-1 text-left min-w-[130px]">Name</th>
                <th className="border border-black px-1.5 py-1 text-right min-w-[75px]">Basic Salary</th>
                <th className="border border-black px-1 py-1 text-center w-14">Working Days</th>
                <th className="border border-black px-1.5 py-1 text-right min-w-[75px]">Monthly Pay</th>
                <th className="border border-black px-1.5 py-1 text-right min-w-[85px]">Transportation Allowance</th>
                <th className="border border-black px-1 py-1 text-center w-10">OT</th>
                <th className="border border-black px-1.5 py-1 text-right min-w-[75px]">Respo. Allowance</th>
                <th className="border border-black px-1.5 py-1 text-right min-w-[80px] bg-emerald-50/40 text-emerald-950 print:text-black">Per Diem (Exempt)</th>
                <th className="border border-black px-1.5 py-1 text-right min-w-[80px] bg-blue-50/50">Taxable Earning</th>
                <th className="border border-black px-1.5 py-1 text-right min-w-[80px] bg-gray-50">Gross Salary</th>
                <th className="border border-black px-1.5 py-1 text-right min-w-[75px] bg-rose-50/50 text-rose-900 print:text-black">Income Tax</th>
                <th className="border border-black px-1.5 py-1 text-right min-w-[75px] bg-blue-50/50 text-blue-900 print:text-black">Pension From Employee (7%)</th>
                <th className="border border-black px-1.5 py-1 text-right min-w-[75px] text-gray-700 print:text-black">Pension From Company (11%)</th>
                <th className="border border-black px-1 py-1 text-center w-12">Loan</th>
                <th className="border border-black px-1.5 py-1 text-right min-w-[80px] bg-amber-50/50">Total Deduction</th>
                <th className="border border-black px-2 py-1 text-right min-w-[85px] bg-emerald-50/50 font-extrabold text-emerald-950 print:text-black">Net Pay</th>
                <th className="border border-black px-2 py-1 text-center w-16">Sign.</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((row, idx) => (
                <tr key={idx} className="hover:bg-yellow-50/40 border-b border-black">
                  <td className="border border-black px-1.5 py-1 text-center font-mono">
                    {row.no}
                  </td>
                  <td className="border border-black px-2 py-1 font-semibold text-left">
                    <div className="flex items-center justify-between gap-1">
                      <div>
                        <button
                          type="button"
                          onClick={() => setSelectedDrilldown(row)}
                          className="text-left hover:underline text-blue-950 print:text-black hover:text-blue-700 cursor-pointer block"
                          title="Click to view full statutory tax drilldown"
                        >
                          {row.name}
                        </button>
                        <div className="flex items-center gap-1.5 text-[9.5px] text-gray-600 print:text-black font-sans font-normal mt-0.5">
                          {row.position && <span className="truncate max-w-[130px]">{row.position}</span>}
                          <span
                            className={`px-1 rounded text-[9px] font-bold border print:border-none ${
                              (row.employmentType || "PERMANENT") === "PERMANENT"
                                ? "bg-emerald-50 text-emerald-800 border-emerald-300 print:bg-transparent print:text-black"
                                : (row.employmentType || "PERMANENT") === "CONTRACT"
                                ? "bg-sky-50 text-sky-800 border-sky-300 print:bg-transparent print:text-black"
                                : "bg-amber-50 text-amber-800 border-amber-300 print:bg-transparent print:text-black"
                            }`}
                          >
                            {(row.employmentType || "PERMANENT") === "PERMANENT" && "ቋሚ"}
                            {(row.employmentType || "PERMANENT") === "CONTRACT" && "ውል"}
                            {((row.employmentType || "PERMANENT") === "DAILY_LABOR" || (row.employmentType || "PERMANENT") === "CASUAL") && "የቀን"}
                          </span>
                        </div>
                      </div>
                      <div className="no-print flex items-center gap-1 shrink-0">
                        {row.id ? (
                          <EditPayrollRecordModal
                            record={{
                              id: row.id,
                              employeeName: row.name,
                              employeeCode: row.employeeCode || `EMP-${row.no}`,
                              department: row.department || "Site Operations",
                              basicSalary: row.basicSalary,
                              allowances:
                                (row.transportationAllowance || 0) +
                                (row.ot || 0) +
                                (row.respoAllowance || 0),
                              perDiemAllowance: row.perDiemAllowance || 0,
                              nonTaxablePerDiem: row.nonTaxablePerDiem ?? (row.perDiemAllowance || 0),
                              taxablePerDiemExcess: row.taxablePerDiemExcess || 0,
                              taxAmount: row.incomeTax,
                              deductions: row.pensionEmployee7,
                              netPay: row.netPay,
                              loanDeduction: row.loan || 0,
                            }}
                          />
                        ) : (
                          <button
                            type="button"
                            onClick={() => setEditingSampleRow(row)}
                            className="p-1 rounded text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            title="Add / Edit Additional Payment for this Staff"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {dataSource === "enterprise_sample" && row.no > 3 && (
                          <button
                            type="button"
                            onClick={() => handleDeleteRow(row.no)}
                            className="text-gray-400 hover:text-rose-600 p-0.5 rounded cursor-pointer"
                            title="Delete added row"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="border border-black px-1.5 py-1 text-right font-mono">
                    {row.basicSalary.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="border border-black px-1 py-1 text-center font-mono">
                    {row.workingDays.toFixed(2)}
                  </td>
                  <td className="border border-black px-1.5 py-1 text-right font-mono">
                    {row.monthlyPay.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="border border-black px-1.5 py-1 text-right font-mono excel-cell-comment-wrap">
                    {row.transportationAllowance > 0
                      ? row.transportationAllowance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                      : "-"}
                    <span className="excel-comment-indicator" />
                    <span className="excel-comment-box">
                      <strong>Transportation Allowance:</strong>
                      <br />
                      100% Tax & Pension Exempt per Ministry Directives.
                    </span>
                  </td>
                  <td className="border border-black px-1 py-1 text-center font-mono">
                    {row.ot > 0 ? row.ot.toFixed(2) : "0"}
                  </td>
                  <td className="border border-black px-1.5 py-1 text-right font-mono">
                    {row.respoAllowance > 0
                      ? row.respoAllowance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                      : "-"}
                  </td>
                  <td className="border border-black px-1.5 py-1 text-right font-mono text-emerald-900 print:text-black bg-emerald-50/20 excel-cell-comment-wrap">
                    {(row.perDiemAllowance || 0) > 0
                      ? (row.perDiemAllowance || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                      : "-"}
                    <span className="excel-comment-indicator" />
                    <span className="excel-comment-box">
                      <strong>Per Diem (ውሎ አበል):</strong>
                      <br />
                      Non-Taxable Ethiopian Standard ({(row.nonTaxablePerDiem ?? (row.perDiemAllowance || 0)).toFixed(2)} ETB exempt per Reg. 410/2017 Art. 8).
                    </span>
                  </td>
                  <td className="border border-black px-1.5 py-1 text-right font-mono font-semibold bg-blue-50/30 excel-cell-comment-wrap">
                    {row.taxableEarning.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    <span className="excel-comment-indicator" />
                    <span className="excel-comment-box">
                      <strong>Taxable Earning Formula:</strong>
                      <br />
                      = Basic Salary ({row.basicSalary.toFixed(2)}) + Respo ({row.respoAllowance.toFixed(2)})
                    </span>
                  </td>
                  <td className="border border-black px-1.5 py-1 text-right font-mono font-semibold bg-gray-50/50 excel-cell-comment-wrap">
                    {row.grossSalary.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    <span className="excel-comment-indicator" />
                    <span className="excel-comment-box">
                      <strong>Gross Salary Formula:</strong>
                      <br />
                      = Taxable ({row.taxableEarning.toFixed(2)}) + Transport ({row.transportationAllowance.toFixed(2)})
                    </span>
                  </td>
                  <td className="border border-black px-1.5 py-1 text-right font-mono font-bold text-rose-900 print:text-black bg-rose-50/20 excel-cell-comment-wrap">
                    <button
                      type="button"
                      onClick={() => setSelectedDrilldown(row)}
                      className="hover:underline text-rose-900 print:text-black cursor-pointer"
                      title="Click to view tax calculation breakdown"
                    >
                      {row.incomeTax.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </button>
                    <span className="excel-comment-indicator" />
                    <span className="excel-comment-box">
                      <strong>Income Tax (Schedule A):</strong>
                      <br />
                      Taxable: {row.taxableEarning.toLocaleString()} ETB
                      <br />
                      Bracket: Above 14,000 ETB (35%)
                      <br />
                      = ({row.taxableEarning.toFixed(2)} × 35%) - 2,050.00
                      <br />
                      = {row.incomeTax.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </span>
                  </td>
                  <td className="border border-black px-1.5 py-1 text-right font-mono text-blue-900 print:text-black bg-blue-50/20 excel-cell-comment-wrap">
                    {row.pensionEmployee7.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    <span className="excel-comment-indicator" />
                    <span className="excel-comment-box">
                      <strong>Employee Pension (7%):</strong>
                      <br />
                      = Basic Salary ({row.basicSalary.toLocaleString()}) × 7%
                      <br />
                      = {row.pensionEmployee7.toFixed(2)} ETB
                    </span>
                  </td>
                  <td className="border border-black px-1.5 py-1 text-right font-mono text-gray-700 print:text-black excel-cell-comment-wrap">
                    {row.pensionCompany11.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    <span className="excel-comment-indicator" />
                    <span className="excel-comment-box">
                      <strong>Employer Pension (11%):</strong>
                      <br />
                      = Basic Salary ({row.basicSalary.toLocaleString()}) × 11%
                      <br />
                      = {row.pensionCompany11.toFixed(2)} ETB
                    </span>
                  </td>
                  <td className="border border-black px-1 py-1 text-center font-mono">
                    {row.loan > 0 ? row.loan.toFixed(2) : "0.00"}
                  </td>
                  <td className="border border-black px-1.5 py-1 text-right font-mono font-bold bg-amber-50/30 excel-cell-comment-wrap">
                    {row.totalDeduction.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    <span className="excel-comment-indicator" />
                    <span className="excel-comment-box">
                      <strong>Total Deduction Formula:</strong>
                      <br />
                      = Tax ({row.incomeTax.toFixed(2)}) + Pension ({row.pensionEmployee7.toFixed(2)}) + Loan ({row.loan.toFixed(2)})
                    </span>
                  </td>
                  <td className="border border-black px-2 py-1 text-right font-mono font-extrabold text-emerald-950 print:text-black bg-emerald-50/40 excel-cell-comment-wrap">
                    {row.netPay.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    <span className="excel-comment-indicator" />
                    <span className="excel-comment-box">
                      <strong>Net Pay Formula:</strong>
                      <br />
                      = Gross ({row.grossSalary.toFixed(2)}) - Total Deductions ({row.totalDeduction.toFixed(2)})
                    </span>
                  </td>
                  <td className="border border-black px-2 py-1 text-center italic font-serif text-[10px]">
                    {row.signature}
                  </td>
                </tr>
              ))}
            </tbody>
            {/* Totals Row */}
            <tfoot className="bg-gray-100 font-extrabold border-t-2 border-b-2 border-black">
              <tr>
                <td colSpan={2} className="border border-black px-2 py-1.5 text-left italic">
                  Total diff. to be paid
                </td>
                <td className="border border-black px-1.5 py-1.5 text-right font-mono">
                  {totals.basicSalary.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <td className="border border-black px-1 py-1.5 text-center font-mono">
                  {totals.workingDays.toFixed(2)}
                </td>
                <td className="border border-black px-1.5 py-1.5 text-right font-mono">
                  {totals.monthlyPay.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <td className="border border-black px-1.5 py-1.5 text-right font-mono">
                  {totals.transportationAllowance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <td className="border border-black px-1 py-1.5 text-center font-mono">
                  -
                </td>
                <td className="border border-black px-1.5 py-1.5 text-right font-mono">
                  {totals.respoAllowance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <td className="border border-black px-1.5 py-1.5 text-right font-mono text-emerald-900 print:text-black">
                  {totals.perDiemAllowance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <td className="border border-black px-1.5 py-1.5 text-right font-mono">
                  {totals.taxableEarning.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <td className="border border-black px-1.5 py-1.5 text-right font-mono">
                  {totals.grossSalary.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <td className="border border-black px-1.5 py-1.5 text-right font-mono text-rose-900 print:text-black">
                  {totals.incomeTax.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <td className="border border-black px-1.5 py-1.5 text-right font-mono text-blue-900 print:text-black">
                  {totals.pensionEmployee7.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <td className="border border-black px-1.5 py-1.5 text-right font-mono text-gray-700 print:text-black">
                  {totals.pensionCompany11.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <td className="border border-black px-1 py-1.5 text-center font-mono">
                  -
                </td>
                <td className="border border-black px-1.5 py-1.5 text-right font-mono">
                  {totals.totalDeduction.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <td className="border border-black px-2 py-1.5 text-right font-mono text-emerald-950 print:text-black font-black">
                  {totals.netPay.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <td className="border border-black px-2 py-1.5 text-center"></td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* 4-Signatory Approval Block */}
        <div className="mt-4 pt-3 border-t border-black grid grid-cols-4 gap-4 text-xs font-sans">
          {/* Signatory 1: Prepared By */}
          <div className="p-2 border border-gray-300 rounded bg-gray-50/50 print:bg-transparent print:border-none">
            <div className="font-bold flex items-center justify-between">
              <span>Prepared By: Hanna M.</span>
              <span className="text-[9px] px-1 py-0.2 bg-emerald-100 text-emerald-800 rounded font-mono uppercase">
                Prepared
              </span>
            </div>
            <div className="text-[10px] text-gray-500 italic mt-0.5">Junior HR Officer (ጀማሪ የሰው ኃይል ኦፊሰር)</div>
            <div className="mt-2 text-xs font-serif italic text-blue-900 print:text-black">
              Sign: <span className="font-bold underline decoration-blue-600">Hanna M.</span> (Digital Stamp)
            </div>
            <div className="text-[10px] text-gray-700 mt-1 font-mono">
              Date: {periodInfo.ethiopianMonthAmharic} {periodInfo.ethiopianYear} ዓ.ም
            </div>
          </div>

          {/* Signatory 2: Checked By */}
          <div className="p-2 border border-gray-300 rounded bg-gray-50/50 print:bg-transparent print:border-none">
            <div className="font-bold flex items-center justify-between">
              <span>Cheaked By: Menbere Fikadu</span>
              {currentStatus !== "DRAFT" ? (
                <span className="text-[9px] px-1 py-0.2 bg-blue-100 text-blue-800 rounded font-mono uppercase">
                  Audited
                </span>
              ) : (
                <span className="text-[9px] text-gray-400 font-mono">Pending</span>
              )}
            </div>
            <div className="text-[10px] text-gray-500 italic mt-0.5">Senior HR Officer (ከፍተኛ የሰው ኃይል ኦፊሰር)</div>
            {currentStatus !== "DRAFT" ? (
              <>
                <div className="mt-2 text-xs font-serif italic text-blue-900 print:text-black">
                  Sign: <span className="font-bold underline decoration-blue-600">Menbere Fikadu</span> (Verified)
                </div>
                <div className="text-[10px] text-gray-700 mt-1 font-mono">
                  Date: {periodInfo.ethiopianMonthAmharic} {periodInfo.ethiopianYear} ዓ.ም
                </div>
              </>
            ) : (
              <>
                <div className="mt-4 border-b border-black w-3/4"></div>
                <div className="text-[10px] text-gray-700 mt-1">Sign: ___________________</div>
                <div className="text-[10px] text-gray-700 mt-1">Date: ___________________</div>
              </>
            )}
          </div>

          {/* Signatory 3: Authorized By */}
          <div className="p-2 border border-gray-300 rounded bg-gray-50/50 print:bg-transparent print:border-none">
            <div className="font-bold flex items-center justify-between">
              <span>Authorized by: Samuel Amare</span>
              {currentStatus === "VERIFIED" || currentStatus === "APPROVED" || currentStatus === "PAID" ? (
                <span className="text-[9px] px-1 py-0.2 bg-amber-100 text-amber-800 rounded font-mono uppercase">
                  Verified
                </span>
              ) : (
                <span className="text-[9px] text-gray-400 font-mono">Pending</span>
              )}
            </div>
            <div className="text-[10px] text-gray-500 italic mt-0.5">Head, HR & Admin Dep. (መምሪያ ኃላፊ)</div>
            {currentStatus === "VERIFIED" || currentStatus === "APPROVED" || currentStatus === "PAID" ? (
              <>
                <div className="mt-2 text-xs font-serif italic text-blue-900 print:text-black">
                  Sign: <span className="font-bold underline decoration-blue-600">Samuel Amare</span> (Authorized)
                </div>
                <div className="text-[10px] text-gray-700 mt-1 font-mono">
                  Date: {periodInfo.ethiopianMonthAmharic} {periodInfo.ethiopianYear} ዓ.ም
                </div>
              </>
            ) : (
              <>
                <div className="mt-4 border-b border-black w-3/4"></div>
                <div className="text-[10px] text-gray-700 mt-1">Sign: ___________________</div>
                <div className="text-[10px] text-gray-700 mt-1">Date: ___________________</div>
              </>
            )}
          </div>

          {/* Signatory 4: Approved By */}
          <div className="p-2 border border-gray-300 rounded bg-gray-50/50 print:bg-transparent print:border-none">
            <div className="font-bold flex items-center justify-between">
              <span>Approved by: Selam H/Michael</span>
              {currentStatus === "APPROVED" || currentStatus === "PAID" ? (
                <span className="text-[9px] px-1 py-0.2 bg-emerald-100 text-emerald-800 rounded font-mono uppercase font-bold">
                  Approved
                </span>
              ) : (
                <span className="text-[9px] text-gray-400 font-mono">Pending</span>
              )}
            </div>
            <div className="text-[10px] text-gray-500 italic mt-0.5">General Manager (ዋና ሥራ አስኪያጅ)</div>
            {currentStatus === "APPROVED" || currentStatus === "PAID" ? (
              <>
                <div className="mt-2 text-xs font-serif italic text-emerald-950 print:text-black">
                  Sign: <span className="font-bold underline decoration-emerald-600">Selam H/Michael</span> (Executive Seal)
                </div>
                <div className="text-[10px] text-gray-700 mt-1 font-mono">
                  Date: {periodInfo.ethiopianMonthAmharic} {periodInfo.ethiopianYear} ዓ.ም
                </div>
              </>
            ) : (
              <>
                <div className="mt-4 border-b border-black w-3/4"></div>
                <div className="text-[10px] text-gray-700 mt-1">Sign: ___________________</div>
                <div className="text-[10px] text-gray-700 mt-1">Date: ___________________</div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Row Tax Drilldown Modal */}
      {selectedDrilldown && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in no-print">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-xl w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-blue-50 dark:bg-blue-950 text-blue-600 rounded-lg">
                  <Calculator className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-gray-900 dark:text-white">
                    Statutory Tax Drilldown & Verification
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {selectedDrilldown.name} • {projectTitle}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDrilldown(null)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-gray-50 dark:bg-slate-800 rounded-xl space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Basic Salary:</span>
                  <span className="font-mono font-bold text-gray-900 dark:text-white">
                    {selectedDrilldown.basicSalary.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Responsibility Allowance (Taxable):</span>
                  <span className="font-mono font-bold text-gray-900 dark:text-white">
                    {selectedDrilldown.respoAllowance.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </span>
                </div>
                <div className="flex justify-between border-t border-gray-200 dark:border-slate-700 pt-1.5">
                  <span className="font-bold text-blue-600">Total Taxable Earning:</span>
                  <span className="font-mono font-bold text-blue-600">
                    {selectedDrilldown.taxableEarning.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-emerald-600">Transportation Allowance (Exempt):</span>
                  <span className="font-mono font-bold text-emerald-600">
                    +{selectedDrilldown.transportationAllowance.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </span>
                </div>
                <div className="flex justify-between border-t border-gray-200 dark:border-slate-700 pt-1.5">
                  <span className="font-bold text-gray-900 dark:text-white">Gross Salary:</span>
                  <span className="font-mono font-extrabold text-gray-900 dark:text-white">
                    {selectedDrilldown.grossSalary.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </span>
                </div>
              </div>

              {/* Progressive Tax Tiers Calculation */}
              <div className="p-3 bg-rose-50 dark:bg-rose-950/30 rounded-xl border border-rose-200 dark:border-rose-900/50 space-y-1.5">
                <div className="font-bold text-rose-900 dark:text-rose-300">
                  Employment Income Tax (Schedule A):
                </div>
                <div className="text-[11px] text-rose-800 dark:text-rose-400 font-mono">
                  Tier: Above 14,000 ETB (Rate: 35%, Deduction Constant: 2,050.00 ETB)
                  <br />
                  Calculation: ({selectedDrilldown.taxableEarning.toLocaleString()} × 35%) - 2,050.00
                  <br />
                  Tax Amount = <strong>{selectedDrilldown.incomeTax.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB</strong>
                </div>
              </div>

              {/* Pension */}
              <div className="p-3 bg-blue-50 dark:bg-blue-950/30 rounded-xl border border-blue-200 dark:border-blue-900/50 space-y-1">
                <div className="font-bold text-blue-900 dark:text-blue-300">
                  POEPA Pension Contribution (Proclamation No. 1268/2022):
                </div>
                <div className="text-[11px] text-blue-800 dark:text-blue-400 font-mono">
                  Employee (7% of Basic): {selectedDrilldown.basicSalary.toLocaleString()} × 7% = <strong>{selectedDrilldown.pensionEmployee7.toFixed(2)} ETB</strong>
                  <br />
                  Employer (11% of Basic): {selectedDrilldown.basicSalary.toLocaleString()} × 11% = <strong>{selectedDrilldown.pensionCompany11.toFixed(2)} ETB</strong>
                </div>
              </div>

              {/* Net Pay */}
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 rounded-xl border border-emerald-200 dark:border-emerald-900/50 flex items-center justify-between">
                <div>
                  <span className="font-bold text-emerald-900 dark:text-emerald-300 block">
                    Net Take-Home Pay:
                  </span>
                  <span className="text-[10px] text-emerald-700 dark:text-emerald-400">
                    Gross ({selectedDrilldown.grossSalary.toFixed(2)}) - Deductions ({selectedDrilldown.totalDeduction.toFixed(2)})
                  </span>
                </div>
                <span className="text-base font-black font-mono text-emerald-700 dark:text-emerald-300">
                  {selectedDrilldown.netPay.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-gray-200 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedDrilldown(null)}
                className="px-4 py-2 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-800 dark:text-gray-200 rounded-lg text-xs font-semibold cursor-pointer"
              >
                Close Drilldown
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Staff Row Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in no-print">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-blue-50 dark:bg-blue-950 text-blue-600 rounded-lg">
                  <Plus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-gray-900 dark:text-white">
                    Add Staff Member to Payroll Sheet
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Automatic Ethiopian tax proclamation & pension deduction calculation
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddStaff} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-gray-700 dark:text-gray-300">
                    Full Employee Name (የሠራተኛው ሙሉ ስም):
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Alemayehu Bekele Mengistu"
                    value={newStaff.name}
                    onChange={(e) => setNewStaff({ ...newStaff, name: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-gray-700 dark:text-gray-300">
                    Position / Role (የሥራ መደብ):
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Senior Site Civil Engineer"
                    value={newStaff.position}
                    onChange={(e) => setNewStaff({ ...newStaff, position: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-gray-700 dark:text-gray-300">
                    Classification (ምድብ):
                  </label>
                  <select
                    value={newStaff.employmentType}
                    onChange={(e) => setNewStaff({ ...newStaff, employmentType: e.target.value })}
                    className="w-full px-2.5 py-2 text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-semibold focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="PERMANENT">Permanent (ቋሚ)</option>
                    <option value="CONTRACT">Contract (ውል)</option>
                    <option value="DAILY_LABOR">Daily Labor (የቀን)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-gray-700 dark:text-gray-300">
                    Project (ፕሮጀክት):
                  </label>
                  <select
                    value={newStaff.project}
                    onChange={(e) => setNewStaff({ ...newStaff, project: e.target.value })}
                    className="w-full px-2.5 py-2 text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium focus:ring-2 focus:ring-blue-500"
                  >
                    {projectsList.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-gray-700 dark:text-gray-300">
                    Location / Site (ሳይት):
                  </label>
                  <select
                    value={newStaff.location}
                    onChange={(e) => setNewStaff({ ...newStaff, location: e.target.value })}
                    className="w-full px-2.5 py-2 text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium focus:ring-2 focus:ring-blue-500"
                  >
                    {locationsList.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-gray-700 dark:text-gray-300">
                    Basic Salary (ETB):
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={newStaff.basicSalary}
                    onChange={(e) => setNewStaff({ ...newStaff, basicSalary: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono font-bold focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-gray-700 dark:text-gray-300">
                    Working Days:
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="1"
                    max="30"
                    required
                    value={newStaff.workingDays}
                    onChange={(e) => setNewStaff({ ...newStaff, workingDays: parseFloat(e.target.value) || 30 })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-gray-700 dark:text-gray-300">
                    Transport Allowance (Exempt):
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={newStaff.transportationAllowance}
                    onChange={(e) => setNewStaff({ ...newStaff, transportationAllowance: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-gray-700 dark:text-gray-300">
                    Responsibility Allowance (Taxable):
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={newStaff.respoAllowance}
                    onChange={(e) => setNewStaff({ ...newStaff, respoAllowance: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-gray-700 dark:text-gray-300">
                    Loan Deduction (ETB):
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={newStaff.loan}
                    onChange={(e) => setNewStaff({ ...newStaff, loan: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-gray-700 dark:text-gray-300">
                    Signatory Initials:
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. A.B."
                    value={newStaff.signature}
                    onChange={(e) => setNewStaff({ ...newStaff, signature: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Instant Calculation Preview */}
              {(() => {
                const monthlyPay = Math.round(((newStaff.basicSalary / 30) * newStaff.workingDays) * 100) / 100;
                const taxableEarning = monthlyPay + newStaff.respoAllowance + newStaff.ot;
                const grossSalary = taxableEarning + newStaff.transportationAllowance;
                const taxResult = computeEthiopianTax(taxableEarning, 0, 0, taxScale);
                const incomeTax = taxResult.incomeTax;
                const isExempt = newStaff.employmentType === "DAILY_LABOR" || (newStaff as any).isPensionExempt;
                const pension7 = isExempt ? 0 : Math.round(newStaff.basicSalary * 0.07 * 100) / 100;
                const totalDed = Math.round((incomeTax + pension7 + newStaff.loan) * 100) / 100;
                const net = Math.round((grossSalary - totalDed) * 100) / 100;

                return (
                  <div className="p-3 bg-gray-50 dark:bg-slate-800/80 rounded-xl border border-gray-200 dark:border-slate-700 space-y-1 text-[11px]">
                    <div className="font-bold text-gray-800 dark:text-gray-200">
                      Calculated Values:
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-gray-600 dark:text-gray-400">
                      <div>Taxable: <strong className="font-mono text-gray-900 dark:text-white">{taxableEarning.toFixed(2)}</strong></div>
                      <div>Tax: <strong className="font-mono text-rose-600">{incomeTax.toFixed(2)}</strong></div>
                      <div>Pension 7%: <strong className="font-mono text-blue-600">{pension7.toFixed(2)}</strong></div>
                    </div>
                    <div className="pt-1 border-t border-gray-200 dark:border-slate-700 flex justify-between font-bold">
                      <span className="text-gray-700 dark:text-gray-300">Estimated Net Pay:</span>
                      <span className="font-mono text-emerald-600 text-xs">{net.toFixed(2)} ETB</span>
                    </div>
                  </div>
                );
              })()}

              <div className="pt-2 border-t border-gray-200 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-800 dark:text-gray-200 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
                >
                  Add to Payroll Sheet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingSampleRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in no-print">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-slate-800">
              <div>
                <h3 className="font-bold text-base text-gray-900 dark:text-white">
                  Edit Additional Payments: {editingSampleRow.name}
                </h3>
                <p className="text-xs text-gray-500">
                  {editingSampleRow.position || "Staff"} • Row #{editingSampleRow.no}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingSampleRow(null)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-white hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateSampleRow} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Basic Monthly Salary (ETB)
                </label>
                <input
                  type="number"
                  name="basicSalary"
                  defaultValue={editingSampleRow.basicSalary}
                  step="0.01"
                  required
                  className="w-full px-3 py-1.5 font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Working Days (የሥራ ቀናት)
                </label>
                <input
                  type="number"
                  name="workingDays"
                  defaultValue={editingSampleRow.workingDays}
                  step="0.5"
                  required
                  className="w-full px-3 py-1.5 font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <span className="font-semibold text-gray-700 dark:text-gray-300">
                    🚚 Transportation Allowance (ETB)
                  </span>
                  <span className="text-[10px] text-emerald-600 font-bold">
                    Exempt ≤ 2,200 ETB
                  </span>
                </div>
                <input
                  type="number"
                  name="transportationAllowance"
                  defaultValue={editingSampleRow.transportationAllowance}
                  step="0.01"
                  className="w-full px-3 py-1.5 font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  ⏱️ Overtime Pay (OT) (ETB)
                </label>
                <input
                  type="number"
                  name="ot"
                  defaultValue={editingSampleRow.ot}
                  step="0.01"
                  className="w-full px-3 py-1.5 font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  🏗️ Responsibility / Site Allowance (ETB)
                </label>
                <input
                  type="number"
                  name="respoAllowance"
                  defaultValue={editingSampleRow.respoAllowance}
                  step="0.01"
                  className="w-full px-3 py-1.5 font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>

              <div className="pt-3 border-t border-gray-200 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingSampleRow(null)}
                  className="px-3.5 py-1.5 rounded-xl border border-gray-300 dark:border-slate-700 hover:bg-gray-100 text-gray-700 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold"
                >
                  Save & Update Sheet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

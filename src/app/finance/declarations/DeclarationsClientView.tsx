"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Receipt,
  FileSpreadsheet,
  Printer,
  ChevronRight,
  TrendingUp,
  Percent,
  Calendar,
  Building2,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Layers,
  ArrowRight,
  Download,
  Filter,
  DollarSign,
  Cpu,
  Lock,
  Users,
  Search,
  Check,
  CreditCard,
  FileText,
  BadgeCheck,
  ExternalLink,
  Plus,
} from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  ETHIOPIAN_MONTHS,
  gregorianToEthiopian,
  formatEthiopianDate,
} from "@/lib/ethiopianCalendar";
import { computeMonthlyVatSummary } from "@/lib/eInvoicing";
import { RemittanceModal } from "./RemittanceModal";
import {
  PrintablePit01Modal,
  PrintablePen01Modal,
  Pit01Data,
  Pen01Data,
} from "./PrintableDeclarations";

export interface SerializedInvoice {
  id: string;
  invoiceNo: string;
  issueDate: string;
  clientName: string;
  clientTin: string | null;
  clientVatNo: string | null;
  billingPeriod: string;
  title: string;
  projectName?: string;
  contractNo?: string;
  grossValuation: number;
  advanceAmortization: number;
  retentionWithheld: number;
  vatAmount: number;
  whtAmount: number;
  totalInvoiceAmount: number;
  netAmountBilled: number;
  status: string;
}

export interface SerializedVoucher {
  id: string;
  voucherNo: string;
  voucherDate: string;
  payeeName: string;
  payeeTin: string | null;
  payeeVatNo: string | null;
  category: string;
  projectName?: string;
  supplierName?: string;
  grossAmount: number;
  vatAmount: number;
  whtAmount: number;
  totalInvoiceAmount: number;
  netPayable: number;
  status: string;
}

export interface SerializedWhtReceipt {
  id: string;
  receiptNo: string;
  receiptDate: string;
  receiptDateEth: string;
  payeeName: string;
  payeeTin: string | null;
  taxReason: string;
  grossBase: number;
  taxRate: number;
  taxWithheld: number;
  remittedToMoREV: boolean;
  remittanceDate: string | null;
  morevBatchRef: string | null;
  voucherNo?: string;
  projectName?: string;
}

export interface SerializedPayrollDeclarationItem {
  id: string;
  month: number;
  year: number;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  employeeNameAmharic?: string | null;
  tinNumber: string | null;
  pensionId: string | null;
  department: string;
  position: string;
  employmentType: string;
  bankAccount: string | null;
  basicSalary: number;
  allowances: number;
  taxExemptTransport: number;
  taxableIncome: number;
  deductions: number;
  taxAmount: number;
  employeePension: number;
  employerPension: number;
  totalPension: number;
  loanDeduction: number;
  netPay: number;
  status: string;
}

export interface SerializedRemittanceAuditItem {
  id: string;
  timestamp: string;
  action: string;
  entityId: string | null;
  declarationType: string;
  taxPeriod: string;
  month: number;
  year: number;
  amount: number;
  remittanceDate: string;
  remittanceDateEth: string;
  eTaxBatchRef: string;
  bankSlipNo: string;
  bankName: string;
  jvReference?: string | null;
  recordedBy: string;
  notes: string;
}

export interface FiscalPeriodOption {
  id: string;
  periodNumber: number;
  periodNameAm: string;
  periodNameEn: string;
  fiscalYear: string;
  status: string;
}

export interface DeclarationsClientViewProps {
  invoices: SerializedInvoice[];
  vouchers: SerializedVoucher[];
  whtReceipts: SerializedWhtReceipt[];
  payrollRecords?: SerializedPayrollDeclarationItem[];
  remittanceAudits?: SerializedRemittanceAuditItem[];
  companySetting: {
    companyNameEn?: string;
    companyNameAm?: string;
    tinNumber?: string;
    vatNumber?: string;
    address?: string;
    phone?: string;
    email?: string;
    headerImageUrl?: string | null;
    footerImageUrl?: string | null;
    letterheadStyle?: string | null;
    showIsoBadges?: boolean;
  } | null;
  fiscalPeriods: FiscalPeriodOption[];
}

export function DeclarationsClientView({
  invoices,
  vouchers,
  whtReceipts,
  payrollRecords = [],
  remittanceAudits = [],
  companySetting,
  fiscalPeriods,
}: DeclarationsClientViewProps) {
  const [activeTab, setActiveTab] = useState<
    "vat" | "withholding" | "pit" | "pension" | "remittance-ledger" | "schedule-c" | "etr-registry"
  >("vat");

  const [selectedMonth, setSelectedMonth] = useState<number>(1); // 1 = Meskerem
  const [selectedYearEth, setSelectedYearEth] = useState<number>(2017);
  const [searchStaff, setSearchStaff] = useState("");

  // Modal States
  const [remittanceModalOpen, setRemittanceModalOpen] = useState(false);
  const [remittanceType, setRemittanceType] = useState<
    "VAT_01" | "WHT_01" | "PIT_01" | "PEN_01" | "CIT_SCHEDULE_C"
  >("PIT_01");
  const [remittanceAmount, setRemittanceAmount] = useState<number>(0);

  const [pitModalOpen, setPitModalOpen] = useState(false);
  const [penModalOpen, setPenModalOpen] = useState(false);

  // Current Month info
  const currentMonthInfo = ETHIOPIAN_MONTHS[selectedMonth - 1] || ETHIOPIAN_MONTHS[0];
  const taxPeriodLabel = `${currentMonthInfo.nameAm} ${selectedYearEth} ዓ.ም (${currentMonthInfo.nameEn} ${selectedYearEth} EFY)`;

  // -----------------------------------------------------------------
  // 1. VAT DECLARATION RECONCILIATION
  // -----------------------------------------------------------------
  const vatSummary = useMemo(() => {
    return computeMonthlyVatSummary(
      invoices,
      vouchers,
      selectedMonth,
      selectedYearEth
    );
  }, [invoices, vouchers, selectedMonth, selectedYearEth]);

  const monthInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      const d = new Date(inv.issueDate);
      const et = gregorianToEthiopian(d);
      return et.year === selectedYearEth && et.month === selectedMonth;
    });
  }, [invoices, selectedMonth, selectedYearEth]);

  const monthVouchers = useMemo(() => {
    return vouchers.filter((pv) => {
      const d = new Date(pv.voucherDate);
      const et = gregorianToEthiopian(d);
      return et.year === selectedYearEth && et.month === selectedMonth;
    });
  }, [vouchers, selectedMonth, selectedYearEth]);

  // -----------------------------------------------------------------
  // 2. WITHHOLDING TAX DECLARATION
  // -----------------------------------------------------------------
  const monthWhtReceipts = useMemo(() => {
    return whtReceipts.filter((w) => {
      const d = new Date(w.receiptDate);
      const et = gregorianToEthiopian(d);
      return et.year === selectedYearEth && et.month === selectedMonth;
    });
  }, [whtReceipts, selectedMonth, selectedYearEth]);

  const totalWhtBase = monthWhtReceipts.reduce((sum, w) => sum + w.grossBase, 0);
  const totalWhtTax = monthWhtReceipts.reduce((sum, w) => sum + w.taxWithheld, 0);

  // -----------------------------------------------------------------
  // 3. EMPLOYMENT INCOME TAX (SCHEDULE 'A' PIT-01) & POEPA PENSION
  // -----------------------------------------------------------------
  const monthPayrollRecords = useMemo(() => {
    if (!payrollRecords || payrollRecords.length === 0) return [];
    // Primary: match exact selected Ethiopian Year and Month
    const exact = payrollRecords.filter(
      (pr) => pr.year === selectedYearEth && pr.month === selectedMonth
    );
    if (exact.length > 0) return exact;

    // Secondary: match by month across seeded years (e.g., 2019 EFY records)
    const byMonth = payrollRecords.filter((pr) => pr.month === selectedMonth);
    if (byMonth.length > 0) return byMonth;

    // Fallback to all records for active visibility
    return payrollRecords;
  }, [payrollRecords, selectedMonth, selectedYearEth]);

  // PIT Summary
  const pitMetrics = useMemo(() => {
    const headcount = monthPayrollRecords.length;
    const totalGross = monthPayrollRecords.reduce(
      (sum, r) => sum + r.basicSalary + r.allowances,
      0
    );
    const totalExemptTransport = monthPayrollRecords.reduce(
      (sum, r) => sum + r.taxExemptTransport,
      0
    );
    const totalTaxable = monthPayrollRecords.reduce(
      (sum, r) => sum + r.taxableIncome,
      0
    );
    const totalTax = monthPayrollRecords.reduce((sum, r) => sum + r.taxAmount, 0);
    const totalNet = monthPayrollRecords.reduce((sum, r) => sum + r.netPay, 0);

    // 7-Bracket Analysis
    const brackets = [
      { label: "0 - 2,000 ETB (Exempt)", rate: "0%", min: 0, max: 2000 },
      { label: "2,001 - 4,000 ETB", rate: "15%", min: 2000, max: 4000 },
      { label: "4,001 - 7,000 ETB", rate: "20%", min: 4000, max: 7000 },
      { label: "7,001 - 10,000 ETB", rate: "25%", min: 7000, max: 10000 },
      { label: "10,001 - 14,000 ETB", rate: "30%", min: 10000, max: 14000 },
      { label: "Above 14,000 ETB", rate: "35%", min: 14000, max: Infinity },
    ];

    const distribution = brackets.map((b) => {
      const inTier = monthPayrollRecords.filter(
        (r) => r.taxableIncome > b.min && r.taxableIncome <= b.max
      );
      const taxableInTier = inTier.reduce((sum, r) => sum + r.taxableIncome, 0);
      const taxInTier = inTier.reduce((sum, r) => sum + r.taxAmount, 0);
      return {
        label: b.label,
        rate: b.rate,
        count: inTier.length,
        taxableInTier,
        taxInTier,
      };
    });

    return {
      headcount,
      totalGross,
      totalExemptTransport,
      totalTaxable,
      totalTax,
      totalNet,
      distribution,
    };
  }, [monthPayrollRecords]);

  // POEPA Pension Summary (7% Employee + 11% Employer = 18%)
  const pensionMetrics = useMemo(() => {
    const headcount = monthPayrollRecords.length;
    const totalBasicSalary = monthPayrollRecords.reduce(
      (sum, r) => sum + r.basicSalary,
      0
    );
    const totalEmployeePension = monthPayrollRecords.reduce(
      (sum, r) => sum + r.employeePension,
      0
    );
    const totalEmployerPension = monthPayrollRecords.reduce(
      (sum, r) => sum + r.employerPension,
      0
    );
    const totalRemittance = monthPayrollRecords.reduce(
      (sum, r) => sum + r.totalPension,
      0
    );

    return {
      headcount,
      totalBasicSalary,
      totalEmployeePension,
      totalEmployerPension,
      totalRemittance,
    };
  }, [monthPayrollRecords]);

  // Filtered staff list for search query
  const filteredStaff = useMemo(() => {
    if (!searchStaff.trim()) return monthPayrollRecords;
    const q = searchStaff.toLowerCase();
    return monthPayrollRecords.filter(
      (r) =>
        r.employeeName.toLowerCase().includes(q) ||
        r.employeeCode.toLowerCase().includes(q) ||
        (r.tinNumber && r.tinNumber.toLowerCase().includes(q)) ||
        (r.pensionId && r.pensionId.toLowerCase().includes(q)) ||
        r.department.toLowerCase().includes(q)
    );
  }, [monthPayrollRecords, searchStaff]);

  // -----------------------------------------------------------------
  // 4. SCHEDULE 'C' BUSINESS PROFIT TAX TRACKER
  // -----------------------------------------------------------------
  const annualRevenue = useMemo(() => {
    return invoices.reduce((sum, i) => {
      const base = i.grossValuation - i.advanceAmortization - i.retentionWithheld;
      return sum + Math.max(0, base);
    }, 0);
  }, [invoices]);

  const annualAllowableExpenses = useMemo(() => {
    return vouchers.reduce((sum, v) => sum + v.grossAmount, 0);
  }, [vouchers]);

  const grossProfit = Math.max(0, annualRevenue - annualAllowableExpenses);
  const disallowances = grossProfit * 0.05;
  const taxableProfit = grossProfit + disallowances;
  const corporateTaxLiability = taxableProfit * 0.3;

  // Total Monthly Statutory Tax Liability
  const totalMonthlyStatutoryTax =
    (vatSummary.isCredit ? 0 : vatSummary.netVatPayable) +
    totalWhtTax +
    pitMetrics.totalTax +
    pensionMetrics.totalRemittance;

  // -----------------------------------------------------------------
  // EXPORTS
  // -----------------------------------------------------------------
  const exportVatDeclarationCSV = () => {
    const rows = [
      ["FDRE MINISTRY OF REVENUES (MoREV) - MONTHLY VAT DECLARATION"],
      ["Taxpayer Name", companySetting?.companyNameEn || "GENERAL CONTRACTOR & ENGINEERING ENTERPRISE"],
      ["Taxpayer TIN", companySetting?.tinNumber || "0048192841"],
      ["Taxpayer VAT No", companySetting?.vatNumber || "9812749102"],
      ["Tax Period", taxPeriodLabel],
      [""],
      ["OUTPUT VAT (SALES / CERTIFIED WORKS)"],
      ["Invoice No", "Issue Date", "Client Name", "Client TIN", "Taxable Base (ETB)", "VAT 15% (ETB)"],
      ...monthInvoices.map((inv) => {
        const base = Math.max(0, inv.grossValuation - inv.advanceAmortization - inv.retentionWithheld);
        return [
          inv.invoiceNo,
          inv.issueDate.split("T")[0],
          inv.clientName,
          inv.clientTin || "N/A",
          base.toFixed(2),
          inv.vatAmount.toFixed(2),
        ];
      }),
      ["Output VAT Subtotal", "", "", "", vatSummary.outputTaxableBase.toFixed(2), vatSummary.outputVatTotal.toFixed(2)],
      [""],
      ["INPUT VAT (PURCHASES & SUBCONTRACTS)"],
      ["Voucher No", "Voucher Date", "Supplier / Payee", "Payee TIN", "Taxable Base (ETB)", "VAT 15% (ETB)"],
      ...monthVouchers.map((pv) => [
        pv.voucherNo,
        pv.voucherDate.split("T")[0],
        pv.payeeName,
        pv.payeeTin || "N/A",
        pv.grossAmount.toFixed(2),
        pv.vatAmount.toFixed(2),
      ]),
      ["Input VAT Subtotal", "", "", "", vatSummary.inputTaxableBase.toFixed(2), vatSummary.inputVatTotal.toFixed(2)],
      [""],
      ["NET VAT RECONCILIATION SUMMARY"],
      ["Total Output VAT Collected", vatSummary.outputVatTotal.toFixed(2)],
      ["Less Total Allowable Input VAT Paid", vatSummary.inputVatTotal.toFixed(2)],
      [vatSummary.isCredit ? "Net Refundable VAT Credit (Carry-Forward)" : "NET VAT PAYABLE TO MoREV", vatSummary.netVatPayable.toFixed(2)],
    ];

    const csvContent =
      "data:text/csv;charset=utf-8," +
      rows.map((e) => e.map((cell) => `"${cell}"`).join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `MoREV_VAT_Declaration_${currentMonthInfo.nameEn}_${selectedYearEth}_EFY.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportWhtDeclarationCSV = () => {
    const rows = [
      ["FDRE MINISTRY OF REVENUES (MoREV) - WITHHOLDING TAX DECLARATION (PROC. 979/2016 ART. 92)"],
      ["Withholding Agent", companySetting?.companyNameEn || "GENERAL CONTRACTOR & ENGINEERING ENTERPRISE"],
      ["Agent TIN", companySetting?.tinNumber || "0048192841"],
      ["Tax Period", taxPeriodLabel],
      [""],
      ["Receipt No", "Receipt Date", "Payee Name", "Payee TIN", "Category", "Gross Base (ETB)", "Rate", "Tax Withheld (ETB)", "MoREV Status"],
      ...monthWhtReceipts.map((w) => [
        w.receiptNo,
        w.receiptDate.split("T")[0],
        w.payeeName,
        w.payeeTin || "N/A",
        w.taxReason,
        w.grossBase.toFixed(2),
        `${w.taxRate}%`,
        w.taxWithheld.toFixed(2),
        w.remittedToMoREV ? "REMITTED" : "PENDING_REMITTANCE",
      ]),
      ["TOTAL TAX WITHHELD", "", "", "", "", totalWhtBase.toFixed(2), "", totalWhtTax.toFixed(2)],
    ];

    const csvContent =
      "data:text/csv;charset=utf-8," +
      rows.map((e) => e.map((cell) => `"${cell}"`).join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `MoREV_WHT_Declaration_${currentMonthInfo.nameEn}_${selectedYearEth}_EFY.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportPitScheduleCSV = () => {
    const rows = [
      ["FDRE MINISTRY OF REVENUES (MoREV) - SCHEDULE 'A' EMPLOYMENT INCOME TAX RETURN (FORM PIT-01)"],
      ["Employer Name", companySetting?.companyNameEn || "GENERAL CONTRACTOR & ENGINEERING ENTERPRISE"],
      ["Employer TIN", companySetting?.tinNumber || "0048192841"],
      ["Tax Period", taxPeriodLabel],
      ["Statutory Basis", "Proclamation No. 979/2016 & Directive No. 1018/2024 (2,200 ETB Transport Exemption)"],
      [""],
      ["Emp Code", "Full Name", "TIN Number", "Department", "Basic Salary (ETB)", "Allowances (ETB)", "Exempt Transport (ETB)", "Taxable Income (ETB)", "Tax Withheld (ETB)", "Net Pay (ETB)"],
      ...monthPayrollRecords.map((r) => [
        r.employeeCode,
        r.employeeName,
        r.tinNumber || "N/A",
        r.department,
        r.basicSalary.toFixed(2),
        r.allowances.toFixed(2),
        r.taxExemptTransport.toFixed(2),
        r.taxableIncome.toFixed(2),
        r.taxAmount.toFixed(2),
        r.netPay.toFixed(2),
      ]),
      ["TOTALS", `${pitMetrics.headcount} Staff`, "", "", "", "", pitMetrics.totalExemptTransport.toFixed(2), pitMetrics.totalTaxable.toFixed(2), pitMetrics.totalTax.toFixed(2), pitMetrics.totalNet.toFixed(2)],
    ];

    const csvContent =
      "data:text/csv;charset=utf-8," +
      rows.map((e) => e.map((cell) => `"${cell}"`).join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `MoREV_Schedule_A_PIT01_${currentMonthInfo.nameEn}_${selectedYearEth}_EFY.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportPensionScheduleCSV = () => {
    const rows = [
      ["FDRE PRIVATE ORGANIZATIONS EMPLOYEES PENSION AUTHORITY (POEPA) - PENSION CONTRIBUTION SCHEDULE (FORM PEN-01)"],
      ["Enterprise Name", companySetting?.companyNameEn || "GENERAL CONTRACTOR & ENGINEERING ENTERPRISE"],
      ["Enterprise TIN", companySetting?.tinNumber || "0048192841"],
      ["POEPA Scheme No", "POEPA/ETH/2011/04918"],
      ["Contribution Period", taxPeriodLabel],
      ["Statutory Proclamation", "Proclamation No. 715/2011 & Amendment No. 1268/2022 (Total 18%)"],
      [""],
      ["Emp Code", "Full Name", "Pension ID", "TIN Number", "Basic Salary (ETB)", "Employee Share 7% (ETB)", "Employer Share 11% (ETB)", "Total Fund Remittance 18% (ETB)"],
      ...monthPayrollRecords.map((r) => [
        r.employeeCode,
        r.employeeName,
        r.pensionId || "PEN-PENDING",
        r.tinNumber || "N/A",
        r.basicSalary.toFixed(2),
        r.employeePension.toFixed(2),
        r.employerPension.toFixed(2),
        r.totalPension.toFixed(2),
      ]),
      ["TOTALS", `${pensionMetrics.headcount} Staff`, "", "", pensionMetrics.totalBasicSalary.toFixed(2), pensionMetrics.totalEmployeePension.toFixed(2), pensionMetrics.totalEmployerPension.toFixed(2), pensionMetrics.totalRemittance.toFixed(2)],
    ];

    const csvContent =
      "data:text/csv;charset=utf-8," +
      rows.map((e) => e.map((cell) => `"${cell}"`).join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `POEPA_Pension_PEN01_${currentMonthInfo.nameEn}_${selectedYearEth}_EFY.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Prepare Printable Data
  const printablePitData: Pit01Data = {
    taxPeriod: taxPeriodLabel,
    month: selectedMonth,
    year: selectedYearEth,
    headcount: pitMetrics.headcount,
    totalGross: pitMetrics.totalGross,
    totalExemptTransport: pitMetrics.totalExemptTransport,
    totalTaxable: pitMetrics.totalTaxable,
    totalTax: pitMetrics.totalTax,
    totalNet: pitMetrics.totalNet,
    bracketsDistribution: pitMetrics.distribution,
    staffSchedule: monthPayrollRecords,
  };

  const printablePenData: Pen01Data = {
    taxPeriod: taxPeriodLabel,
    month: selectedMonth,
    year: selectedYearEth,
    headcount: pensionMetrics.headcount,
    totalBasicSalary: pensionMetrics.totalBasicSalary,
    totalEmployeePension: pensionMetrics.totalEmployeePension,
    totalEmployerPension: pensionMetrics.totalEmployerPension,
    totalRemittance: pensionMetrics.totalRemittance,
    staffSchedule: monthPayrollRecords,
  };

  const handleOpenRemittance = (
    type: "VAT_01" | "WHT_01" | "PIT_01" | "PEN_01" | "CIT_SCHEDULE_C",
    amt: number
  ) => {
    setRemittanceType(type);
    setRemittanceAmount(amt);
    setRemittanceModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Breadcrumbs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center text-xs text-gray-500 dark:text-gray-400 gap-1.5 mb-1.5">
            <Link href="/" className="hover:text-blue-600 transition-colors">
              ERP Central
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <Link href="/finance" className="hover:text-blue-600 transition-colors">
              Corporate Finance
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="font-semibold text-gray-800 dark:text-gray-200">
              Statutory Declarations &amp; Compliance Hub
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">
              Statutory Tax &amp; Pension Declarations Console
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
              MoREV &amp; POEPA Standard
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-300 dark:border-blue-800">
              Form Models PIT-01 • PEN-01 • VAT-01
            </span>
          </div>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            የኢ.ፌ.ዴ.ሪ ገቢዎች ሚኒስቴር (MoREV) እና የግል ድርጅቶች ሠራተኞች የጡረታ ዋስትና ኤጀንሲ (POEPA) የታክስና የጡረታ ማስታወቂያዎች ማዕከል
          </p>
        </div>

        {/* Global Controls & Ethiopian Month Selector */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs shadow-2xs">
            <Calendar className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              className="bg-transparent font-semibold text-gray-800 dark:text-gray-200 outline-none cursor-pointer"
            >
              {ETHIOPIAN_MONTHS.map((m) => (
                <option key={m.id} value={m.id} className="bg-white dark:bg-slate-900 text-black dark:text-white">
                  {m.nameAm} ({m.nameEn})
                </option>
              ))}
            </select>
            <span className="text-gray-400">|</span>
            <select
              value={selectedYearEth}
              onChange={(e) => setSelectedYearEth(Number(e.target.value))}
              className="bg-transparent font-semibold text-gray-800 dark:text-gray-200 outline-none cursor-pointer"
            >
              <option value={2016} className="bg-white dark:bg-slate-900">2016 ዓ.ም</option>
              <option value={2017} className="bg-white dark:bg-slate-900">2017 ዓ.ም</option>
              <option value={2018} className="bg-white dark:bg-slate-900">2018 ዓ.ም</option>
              <option value={2019} className="bg-white dark:bg-slate-900">2019 ዓ.ም</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => handleOpenRemittance("PIT_01", pitMetrics.totalTax)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition shadow-sm cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Record Remittance</span>
          </button>
        </div>
      </div>

      {/* 6 Executive Statutory Compliance KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        {/* Output VAT */}
        <div className="p-3.5 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 block truncate">
            Output VAT 15% (የሽያጭ)
          </span>
          <div className="mt-1 text-base font-extrabold text-blue-700 dark:text-blue-400 font-mono">
            {vatSummary.outputVatTotal.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB
          </div>
          <span className="text-[10px] text-gray-500 block truncate">
            Base: {vatSummary.outputTaxableBase.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB
          </span>
        </div>

        {/* Net VAT Payable */}
        <div className="p-3.5 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 block truncate">
            {vatSummary.isCredit ? "VAT Credit" : "Net VAT Payable"}
          </span>
          <div className={`mt-1 text-base font-extrabold font-mono ${vatSummary.isCredit ? "text-amber-600" : "text-emerald-700 dark:text-emerald-400"}`}>
            {vatSummary.netVatPayable.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB
          </div>
          <span className="text-[10px] text-gray-500 block truncate">
            {vatSummary.isCredit ? "Carried forward" : "MoREV Form VAT-01"}
          </span>
        </div>

        {/* Supplier WHT */}
        <div className="p-3.5 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 block truncate">
            Supplier WHT 2%/30%
          </span>
          <div className="mt-1 text-base font-extrabold text-red-700 dark:text-red-400 font-mono">
            {totalWhtTax.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB
          </div>
          <span className="text-[10px] text-gray-500 block truncate">
            From {monthWhtReceipts.length} payment vouchers
          </span>
        </div>

        {/* Employment Income Tax */}
        <div className="p-3.5 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 block truncate">
            Staff PIT (Schedule 'A')
          </span>
          <div className="mt-1 text-base font-extrabold text-rose-700 dark:text-rose-400 font-mono">
            {pitMetrics.totalTax.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB
          </div>
          <span className="text-[10px] text-gray-500 block truncate">
            {pitMetrics.headcount} staff on payroll
          </span>
        </div>

        {/* POEPA Pension 18% */}
        <div className="p-3.5 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 block truncate">
            POEPA Pension 18%
          </span>
          <div className="mt-1 text-base font-extrabold text-indigo-700 dark:text-indigo-400 font-mono">
            {pensionMetrics.totalRemittance.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB
          </div>
          <span className="text-[10px] text-gray-500 block truncate">
            7% Emp + 11% Org Fund
          </span>
        </div>

        {/* Total Monthly Statutory Due */}
        <div className="p-3.5 bg-blue-50/70 dark:bg-blue-950/40 rounded-xl border border-blue-200 dark:border-blue-900 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-blue-900 dark:text-blue-300 block truncate">
            Total Remittance Due
          </span>
          <div className="mt-1 text-base font-extrabold text-blue-950 dark:text-blue-200 font-mono">
            {totalMonthlyStatutoryTax.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB
          </div>
          <span className="text-[10px] text-blue-700 dark:text-blue-400 block truncate">
            Due by 30th of month
          </span>
        </div>
      </div>

      {/* Tabs Navigation Strip */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-gray-200 dark:border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab("vat")}
          className={`px-3.5 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === "vat"
              ? "bg-blue-600 text-white shadow-xs"
              : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
          }`}
        >
          <Receipt className="w-3.5 h-3.5" />
          <span>Monthly VAT Return (15%)</span>
        </button>

        <button
          onClick={() => setActiveTab("withholding")}
          className={`px-3.5 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === "withholding"
              ? "bg-blue-600 text-white shadow-xs"
              : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Withholding Declaration (2% / 30%)</span>
        </button>

        <button
          onClick={() => setActiveTab("pit")}
          className={`px-3.5 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === "pit"
              ? "bg-blue-600 text-white shadow-xs"
              : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Staff Income Tax (PIT-01)</span>
          <span className="px-1.5 py-0.2 rounded-md bg-rose-500 text-white text-[10px] font-bold">
            Schedule &apos;A&apos;
          </span>
        </button>

        <button
          onClick={() => setActiveTab("pension")}
          className={`px-3.5 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === "pension"
              ? "bg-blue-600 text-white shadow-xs"
              : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
          }`}
        >
          <Building2 className="w-3.5 h-3.5" />
          <span>POEPA Pension (PEN-01)</span>
          <span className="px-1.5 py-0.2 rounded-md bg-indigo-500 text-white text-[10px] font-bold">
            18% Fund
          </span>
        </button>

        <button
          onClick={() => setActiveTab("remittance-ledger")}
          className={`px-3.5 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === "remittance-ledger"
              ? "bg-blue-600 text-white shadow-xs"
              : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
          }`}
        >
          <CreditCard className="w-3.5 h-3.5" />
          <span>Remittance Ledger &amp; e-Tax Log</span>
          <span className="px-1.5 py-0.2 rounded-md bg-emerald-500 text-white text-[10px] font-bold font-mono">
            {remittanceAudits.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("schedule-c")}
          className={`px-3.5 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === "schedule-c"
              ? "bg-blue-600 text-white shadow-xs"
              : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
          }`}
        >
          <DollarSign className="w-3.5 h-3.5" />
          <span>Corporate Profit Tax (Schedule 'C')</span>
        </button>

        <button
          onClick={() => setActiveTab("etr-registry")}
          className={`px-3.5 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === "etr-registry"
              ? "bg-blue-600 text-white shadow-xs"
              : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
          }`}
        >
          <Cpu className="w-3.5 h-3.5" />
          <span>ETR Terminal Registry</span>
        </button>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* TAB 1: MONTHLY VAT DECLARATION */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "vat" && (
        <div className="space-y-6">
          <div className="p-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <span>Value Added Tax (VAT) Monthly Return - Form VAT-01</span>
                <span className="text-xs font-normal text-gray-500">
                  (ወርሃዊ የተጨማሪ እሴት ታክስ ማስታወቂያ)
                </span>
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Under Value Added Tax Proclamation No. 285/2002 &amp; Directive 1142. Standard 15% rate applied to all certified client billing and allowable purchases.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={exportVatDeclarationCSV}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-700 transition"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export MoREV VAT CSV</span>
              </button>
              <button
                type="button"
                onClick={() => handleOpenRemittance("VAT_01", vatSummary.netVatPayable)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition shadow-xs"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Settle VAT Return</span>
              </button>
            </div>
          </div>

          {/* Side by Side VAT Ledger */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Output VAT (Sales) */}
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xs">
              <div className="px-4 py-3 bg-blue-50/60 dark:bg-blue-950/40 border-b border-gray-200 dark:border-slate-800 flex justify-between items-center">
                <span className="font-bold text-xs text-blue-900 dark:text-blue-300 flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-blue-600" />
                  Output VAT (Sales &amp; Certified Works) - {monthInvoices.length} Invoices
                </span>
                <span className="font-mono font-bold text-xs text-blue-700 dark:text-blue-400">
                  {vatSummary.outputVatTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                </span>
              </div>
              <div className="p-4 overflow-x-auto max-h-96">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-gray-100 dark:border-slate-800 text-[10px] text-gray-400 uppercase">
                      <th className="pb-2">Invoice</th>
                      <th className="pb-2">Client</th>
                      <th className="pb-2 text-right">Taxable Base</th>
                      <th className="pb-2 text-right">VAT 15%</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                    {monthInvoices.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-6 text-center text-gray-400">
                          No client invoices issued in this tax period.
                        </td>
                      </tr>
                    ) : (
                      monthInvoices.map((inv) => (
                        <tr key={inv.id}>
                          <td className="py-2 font-mono font-bold">{inv.invoiceNo}</td>
                          <td className="py-2 text-gray-600 dark:text-gray-300 truncate max-w-[140px]">{inv.clientName}</td>
                          <td className="py-2 text-right font-mono">
                            {(inv.grossValuation - inv.advanceAmortization - inv.retentionWithheld).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-2 text-right font-mono font-bold text-blue-600">
                            {inv.vatAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Input VAT (Purchases) */}
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xs">
              <div className="px-4 py-3 bg-purple-50/60 dark:bg-purple-950/40 border-b border-gray-200 dark:border-slate-800 flex justify-between items-center">
                <span className="font-bold text-xs text-purple-900 dark:text-purple-300 flex items-center gap-1.5">
                  <Receipt className="w-4 h-4 text-purple-600" />
                  Allowable Input VAT (Purchases &amp; Subcontracts) - {monthVouchers.length} Vouchers
                </span>
                <span className="font-mono font-bold text-xs text-purple-700 dark:text-purple-400">
                  {vatSummary.inputVatTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                </span>
              </div>
              <div className="p-4 overflow-x-auto max-h-96">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-gray-100 dark:border-slate-800 text-[10px] text-gray-400 uppercase">
                      <th className="pb-2">Voucher</th>
                      <th className="pb-2">Supplier</th>
                      <th className="pb-2 text-right">Taxable Base</th>
                      <th className="pb-2 text-right">VAT 15%</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                    {monthVouchers.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-6 text-center text-gray-400">
                          No allowable purchase vouchers found for this period.
                        </td>
                      </tr>
                    ) : (
                      monthVouchers.map((pv) => (
                        <tr key={pv.id}>
                          <td className="py-2 font-mono font-bold">{pv.voucherNo}</td>
                          <td className="py-2 text-gray-600 dark:text-gray-300 truncate max-w-[140px]">{pv.payeeName}</td>
                          <td className="py-2 text-right font-mono">{pv.grossAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                          <td className="py-2 text-right font-mono font-bold text-purple-600">
                            {pv.vatAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TAB 2: WITHHOLDING TAX (2% / 30%) */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "withholding" && (
        <div className="space-y-6">
          <div className="p-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <span>Ministry of Revenues Withholding Tax Return - Form WHT-01</span>
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Statutory 2% withholding on local supplies over 10,000 ETB and 30% penalty rate on non-TIN compliant transactions under Proclamation 979/2016 Art. 92.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={exportWhtDeclarationCSV}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-gray-200 hover:bg-gray-50 transition"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export WHT CSV</span>
              </button>
              <button
                type="button"
                onClick={() => handleOpenRemittance("WHT_01", totalWhtTax)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition shadow-xs"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Record WHT Remittance</span>
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xs">
            <div className="p-4 overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-slate-800 text-[10px] text-gray-400 uppercase font-bold">
                    <th className="p-2">Receipt No</th>
                    <th className="p-2">Date (Eth)</th>
                    <th className="p-2">Payee Name</th>
                    <th className="p-2">Payee TIN</th>
                    <th className="p-2">Category</th>
                    <th className="p-2 text-right">Gross Base</th>
                    <th className="p-2 text-center">Rate</th>
                    <th className="p-2 text-right">Tax Withheld</th>
                    <th className="p-2 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {monthWhtReceipts.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-gray-400">
                        No withholding tax receipts found for {taxPeriodLabel}.
                      </td>
                    </tr>
                  ) : (
                    monthWhtReceipts.map((w) => (
                      <tr key={w.id} className="hover:bg-gray-50 dark:hover:bg-slate-850">
                        <td className="p-2 font-mono font-bold text-blue-600">{w.receiptNo}</td>
                        <td className="p-2 text-gray-500 font-serif">{w.receiptDateEth}</td>
                        <td className="p-2 font-bold text-gray-900 dark:text-white">{w.payeeName}</td>
                        <td className="p-2 font-mono text-gray-500">{w.payeeTin || "N/A"}</td>
                        <td className="p-2">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-800">
                            {w.taxReason}
                          </span>
                        </td>
                        <td className="p-2 text-right font-mono">{w.grossBase.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB</td>
                        <td className="p-2 text-center font-bold font-mono">{w.taxRate}%</td>
                        <td className="p-2 text-right font-mono font-bold text-red-600">
                          {w.taxWithheld.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                        </td>
                        <td className="p-2 text-center">
                          {w.remittedToMoREV ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                              REMITTED
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                              PENDING
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TAB 3: EMPLOYMENT INCOME TAX (SCHEDULE 'A' FORM PIT-01) */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "pit" && (
        <div className="space-y-6">
          <div className="p-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="p-1 rounded bg-rose-600 text-white text-xs font-bold">
                  Schedule &apos;A&apos;
                </span>
                <h2 className="text-base font-bold text-gray-900 dark:text-white">
                  Monthly Employment Income Tax Return (Form PIT-01)
                </h2>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                የሰራተኞች ወርሃዊ የደመወዝ ገቢ ግብር ማስታወቂያ ሰንጠረዥ &apos;ሀ&apos; • Income Tax Proclamation No. 979/2016 &amp; MoREV Directive No. 1018/2024 (2,200 ETB transport allowance exemption).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={exportPitScheduleCSV}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-gray-200 hover:bg-gray-50 transition"
                title="Download MoREV e-Tax Batch Upload CSV"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export e-Tax CSV</span>
              </button>
              <button
                type="button"
                onClick={() => setPitModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-gray-200 hover:bg-gray-50 transition"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Form PIT-01</span>
              </button>
              <button
                type="button"
                onClick={() => handleOpenRemittance("PIT_01", pitMetrics.totalTax)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl bg-rose-600 hover:bg-rose-700 text-white transition shadow-xs"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Settle MoREV Tax</span>
              </button>
            </div>
          </div>

          {/* 4 PIT Summary KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
              <span className="text-xs font-bold uppercase text-gray-500">Staff on Payroll</span>
              <div className="mt-1 text-2xl font-black font-mono text-gray-900 dark:text-white">
                {pitMetrics.headcount} Staff
              </div>
              <span className="text-[11px] text-gray-500">Active contracts in period</span>
            </div>

            <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
              <span className="text-xs font-bold uppercase text-gray-500">Gross Wage Emoluments</span>
              <div className="mt-1 text-xl font-black font-mono text-gray-900 dark:text-white">
                {pitMetrics.totalGross.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
              </div>
              <span className="text-[11px] text-gray-500">Basic + contractual allowances</span>
            </div>

            <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
              <span className="text-xs font-bold uppercase text-emerald-600 dark:text-emerald-400">
                Tax-Exempt Transport
              </span>
              <div className="mt-1 text-xl font-black font-mono text-emerald-600 dark:text-emerald-400">
                {pitMetrics.totalExemptTransport.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
              </div>
              <span className="text-[11px] text-gray-500">Directive 1018/2024 statutory deduction</span>
            </div>

            <div className="p-4 bg-rose-50/70 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-900 shadow-xs">
              <span className="text-xs font-bold uppercase text-rose-900 dark:text-rose-300">
                Total MoREV Tax Withheld
              </span>
              <div className="mt-1 text-2xl font-black font-mono text-rose-900 dark:text-rose-200">
                {pitMetrics.totalTax.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
              </div>
              <span className="text-[11px] text-rose-700 dark:text-rose-400 font-bold">
                Progressive 7-bracket schedule
              </span>
            </div>
          </div>

          {/* 7-Bracket Tier Grid */}
          <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-gray-900 dark:text-white flex items-center gap-1.5 uppercase tracking-wide">
                <Percent className="w-4 h-4 text-rose-600" />
                Staff Distribution by MoREV Progressive Tax Tiers (የእርከን ክፍፍል)
              </span>
              <span className="text-[11px] text-gray-400 font-mono">Proclamation No. 979/2016</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {pitMetrics.distribution.map((d, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/50 border border-gray-200 dark:border-slate-700 text-left"
                >
                  <div className="flex justify-between items-center text-[10px] text-gray-500">
                    <span className="font-mono">{d.rate}</span>
                    <span className="font-bold text-gray-900 dark:text-white font-mono">{d.count} Staff</span>
                  </div>
                  <div className="font-bold text-xs text-gray-800 dark:text-gray-200 mt-1 truncate">
                    {d.label}
                  </div>
                  <div className="text-[10px] font-mono text-rose-600 dark:text-rose-400 font-bold mt-1">
                    {d.taxInTier.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Master Staff Schedule Table */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xs space-y-3 p-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <span className="font-bold text-xs text-gray-900 dark:text-white">
                  Schedule &apos;A&apos; Staff Nominal Register ({filteredStaff.length} Employees)
                </span>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-gray-400" />
                <input
                  type="text"
                  value={searchStaff}
                  onChange={(e) => setSearchStaff(e.target.value)}
                  placeholder="Search staff, code, TIN..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs text-gray-800 dark:text-gray-200 outline-none"
                />
              </div>
            </div>

            <div className="overflow-x-auto max-h-[500px]">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="sticky top-0 bg-gray-50 dark:bg-slate-800 text-[10px] uppercase font-bold text-gray-500 border-b border-gray-200 dark:border-slate-700">
                  <tr>
                    <th className="p-2">Code</th>
                    <th className="p-2">Full Name</th>
                    <th className="p-2">TIN Number</th>
                    <th className="p-2">Department</th>
                    <th className="p-2 text-right">Basic Salary</th>
                    <th className="p-2 text-right">Allowances</th>
                    <th className="p-2 text-right text-emerald-600">Exempt Transport</th>
                    <th className="p-2 text-right">Taxable Income</th>
                    <th className="p-2 text-right text-rose-600 font-bold">Tax Amount</th>
                    <th className="p-2 text-right">Net Pay</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {filteredStaff.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-8 text-center text-gray-400">
                        No payroll records found for this period filter.
                      </td>
                    </tr>
                  ) : (
                    filteredStaff.map((s) => (
                      <tr key={s.id} className="hover:bg-gray-50 dark:hover:bg-slate-850">
                        <td className="p-2 font-mono font-bold text-blue-600">{s.employeeCode}</td>
                        <td className="p-2 font-bold text-gray-900 dark:text-white">
                          {s.employeeName}
                          {s.employeeNameAmharic && (
                            <span className="block text-[10px] text-gray-400 font-serif">
                              {s.employeeNameAmharic}
                            </span>
                          )}
                        </td>
                        <td className="p-2 font-mono text-gray-500">{s.tinNumber || "N/A"}</td>
                        <td className="p-2 text-gray-600 dark:text-gray-300">{s.department}</td>
                        <td className="p-2 text-right font-mono">{s.basicSalary.toLocaleString()} ETB</td>
                        <td className="p-2 text-right font-mono">{s.allowances.toLocaleString()} ETB</td>
                        <td className="p-2 text-right font-mono text-emerald-600">
                          {s.taxExemptTransport.toLocaleString()} ETB
                        </td>
                        <td className="p-2 text-right font-mono font-bold">
                          {s.taxableIncome.toLocaleString()} ETB
                        </td>
                        <td className="p-2 text-right font-mono font-black text-rose-700 dark:text-rose-400">
                          {s.taxAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                        </td>
                        <td className="p-2 text-right font-mono">{s.netPay.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TAB 4: POEPA SOCIAL SECURITY PENSION (FORM PEN-01 18%) */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "pension" && (
        <div className="space-y-6">
          <div className="p-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="p-1 rounded bg-indigo-600 text-white text-xs font-bold">
                  18% Fund
                </span>
                <h2 className="text-base font-bold text-gray-900 dark:text-white">
                  POEPA Social Security &amp; Pension Contribution (Form PEN-01)
                </h2>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                የግል ድርጅቶች ሠራተኞች የጡረታ ዋስትና መዋጮ ማስታወቂያ ሰንጠረዥ • Proclamation No. 715/2011 &amp; Amendment No. 1268/2022 (7% Employee + 11% Employer).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={exportPensionScheduleCSV}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-gray-200 hover:bg-gray-50 transition"
                title="Download POEPA e-Pension Batch CSV"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export POEPA CSV</span>
              </button>
              <button
                type="button"
                onClick={() => setPenModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-gray-200 hover:bg-gray-50 transition"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Form PEN-01</span>
              </button>
              <button
                type="button"
                onClick={() => handleOpenRemittance("PEN_01", pensionMetrics.totalRemittance)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white transition shadow-xs"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Settle Pension Fund</span>
              </button>
            </div>
          </div>

          {/* 4 Pension Summary KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
              <span className="text-xs font-bold uppercase text-gray-500">Pensionable Headcount</span>
              <div className="mt-1 text-2xl font-black font-mono text-gray-900 dark:text-white">
                {pensionMetrics.headcount} Staff
              </div>
              <span className="text-[11px] text-gray-500">Tier 1 Private Organization</span>
            </div>

            <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
              <span className="text-xs font-bold uppercase text-gray-500">Basic Salary Base</span>
              <div className="mt-1 text-xl font-black font-mono text-gray-900 dark:text-white">
                {pensionMetrics.totalBasicSalary.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
              </div>
              <span className="text-[11px] text-gray-500">Excludes allowances</span>
            </div>

            <div className="p-4 bg-blue-50/70 dark:bg-blue-950/40 rounded-xl border border-blue-200 dark:border-blue-900 shadow-xs">
              <span className="text-xs font-bold uppercase text-blue-900 dark:text-blue-300">
                Employee Deduction (7%)
              </span>
              <div className="mt-1 text-xl font-black font-mono text-blue-900 dark:text-blue-200">
                {pensionMetrics.totalEmployeePension.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
              </div>
              <span className="text-[11px] text-blue-700 dark:text-blue-400">Withheld from salary</span>
            </div>

            <div className="p-4 bg-indigo-50/70 dark:bg-indigo-950/40 rounded-xl border border-indigo-200 dark:border-indigo-900 shadow-xs">
              <span className="text-xs font-bold uppercase text-indigo-900 dark:text-indigo-300">
                Employer Contribution (11%)
              </span>
              <div className="mt-1 text-xl font-black font-mono text-indigo-900 dark:text-indigo-200">
                {pensionMetrics.totalEmployerPension.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
              </div>
              <span className="text-[11px] text-indigo-700 dark:text-indigo-400">Company direct liability</span>
            </div>
          </div>

          {/* Master Staff Pension Schedule Table */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xs space-y-3 p-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <span className="font-bold text-xs text-gray-900 dark:text-white">
                  Form PEN-01 Pension Contribution Register ({filteredStaff.length} Employees)
                </span>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-gray-400" />
                <input
                  type="text"
                  value={searchStaff}
                  onChange={(e) => setSearchStaff(e.target.value)}
                  placeholder="Search staff, Pension ID..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs text-gray-800 dark:text-gray-200 outline-none"
                />
              </div>
            </div>

            <div className="overflow-x-auto max-h-[500px]">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="sticky top-0 bg-gray-50 dark:bg-slate-800 text-[10px] uppercase font-bold text-gray-500 border-b border-gray-200 dark:border-slate-700">
                  <tr>
                    <th className="p-2">Code</th>
                    <th className="p-2">Full Name</th>
                    <th className="p-2">Pension Scheme ID</th>
                    <th className="p-2">TIN</th>
                    <th className="p-2 text-right">Basic Salary</th>
                    <th className="p-2 text-right text-blue-600 font-bold">Employee (7%)</th>
                    <th className="p-2 text-right text-purple-600 font-bold">Employer (11%)</th>
                    <th className="p-2 text-right text-indigo-700 font-black">Total 18% Fund</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {filteredStaff.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-gray-400">
                        No pension records found for this period filter.
                      </td>
                    </tr>
                  ) : (
                    filteredStaff.map((s) => (
                      <tr key={s.id} className="hover:bg-gray-50 dark:hover:bg-slate-850">
                        <td className="p-2 font-mono font-bold text-blue-600">{s.employeeCode}</td>
                        <td className="p-2 font-bold text-gray-900 dark:text-white">
                          {s.employeeName}
                          {s.employeeNameAmharic && (
                            <span className="block text-[10px] text-gray-400 font-serif">
                              {s.employeeNameAmharic}
                            </span>
                          )}
                        </td>
                        <td className="p-2 font-mono text-gray-500">{s.pensionId || "PEN-PENDING"}</td>
                        <td className="p-2 font-mono text-gray-500">{s.tinNumber || "N/A"}</td>
                        <td className="p-2 text-right font-mono">{s.basicSalary.toLocaleString()} ETB</td>
                        <td className="p-2 text-right font-mono text-blue-700 font-bold">
                          {s.employeePension.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                        </td>
                        <td className="p-2 text-right font-mono text-purple-700 font-bold">
                          {s.employerPension.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                        </td>
                        <td className="p-2 text-right font-mono font-black text-indigo-800 dark:text-indigo-300">
                          {s.totalPension.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TAB 5: STATUTORY REMITTANCE LEDGER & E-TAX BATCH LOG */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "remittance-ledger" && (
        <div className="space-y-6">
          <div className="p-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <span>Statutory Tax &amp; Pension Remittance Ledger</span>
                <span className="text-xs font-normal text-gray-500">
                  (የግብርና የጡረታ ፈንድ ክፍያ ማረጋገጫ መዝገብ)
                </span>
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Centralized audit stream of MoREV e-Tax batch references, CBE payment slips, and POEPA bank transfers.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleOpenRemittance("PIT_01", pitMetrics.totalTax)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Record New Remittance</span>
            </button>
          </div>

          {/* Statutory Deadlines Matrix */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="p-3.5 bg-rose-50/70 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-900">
              <span className="text-[10px] font-bold uppercase text-rose-900 dark:text-rose-300 block">
                MoREV Schedule 'A' PIT
              </span>
              <span className="font-bold text-sm text-gray-900 dark:text-white block mt-1">
                Every 30th of Following Month
              </span>
              <span className="text-[10px] text-slate-500 block">Directive 1018/2024</span>
            </div>

            <div className="p-3.5 bg-blue-50/70 dark:bg-blue-950/40 rounded-xl border border-blue-200 dark:border-blue-900">
              <span className="text-[10px] font-bold uppercase text-blue-900 dark:text-blue-300 block">
                POEPA Pension 18%
              </span>
              <span className="font-bold text-sm text-gray-900 dark:text-white block mt-1">
                Every 30th of Following Month
              </span>
              <span className="text-[10px] text-slate-500 block">Proclamation 1268/2022</span>
            </div>

            <div className="p-3.5 bg-emerald-50/70 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-900">
              <span className="text-[10px] font-bold uppercase text-emerald-900 dark:text-emerald-300 block">
                MoREV VAT Return 15%
              </span>
              <span className="font-bold text-sm text-gray-900 dark:text-white block mt-1">
                Every 30th of Following Month
              </span>
              <span className="text-[10px] text-slate-500 block">Form VAT-01 e-Filing</span>
            </div>

            <div className="p-3.5 bg-amber-50/70 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-900">
              <span className="text-[10px] font-bold uppercase text-amber-900 dark:text-amber-300 block">
                Business Profit Tax (CIT)
              </span>
              <span className="font-bold text-sm text-gray-900 dark:text-white block mt-1">
                Within 4 Months of Year-End
              </span>
              <span className="text-[10px] text-slate-500 block">By Tikimt 30 EFY</span>
            </div>
          </div>

          {/* Audit Stream Table */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xs">
            <div className="p-4 overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-slate-800 text-[10px] uppercase font-bold text-gray-400">
                    <th className="p-2">Type</th>
                    <th className="p-2">Tax Period</th>
                    <th className="p-2">Remittance Date</th>
                    <th className="p-2 text-right">Amount (ETB)</th>
                    <th className="p-2">e-Tax / e-Pension Batch Ref</th>
                    <th className="p-2">Bank Slip / CBE Ref</th>
                    <th className="p-2">Recorded By</th>
                    <th className="p-2">Journal Voucher</th>
                    <th className="p-2 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {remittanceAudits.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-gray-400">
                        No statutory remittance records logged yet. Use the "Record New Remittance" button to log payments.
                      </td>
                    </tr>
                  ) : (
                    remittanceAudits.map((log) => {
                      const jvRef =
                        log.jvReference ||
                        `JV-TAX-${log.declarationType}-${log.year}-${String(log.month).padStart(2, "0")}`;
                      return (
                        <tr key={log.id} className="hover:bg-gray-50 dark:hover:bg-slate-850">
                          <td className="p-2 font-bold font-mono">
                            <span className="px-2 py-0.5 rounded text-[10px] bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300">
                              {log.declarationType}
                            </span>
                          </td>
                          <td className="p-2 font-bold text-gray-800 dark:text-gray-200">{log.taxPeriod}</td>
                          <td className="p-2 text-gray-500 font-mono">
                            {log.remittanceDate.split("T")[0]}
                            {log.remittanceDateEth && (
                              <span className="block text-[10px] font-serif text-gray-400">{log.remittanceDateEth}</span>
                            )}
                          </td>
                          <td className="p-2 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400">
                            {log.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                          </td>
                          <td className="p-2 font-mono text-gray-700 dark:text-gray-300">{log.eTaxBatchRef}</td>
                          <td className="p-2 font-mono text-gray-500">{log.bankSlipNo}</td>
                          <td className="p-2 text-gray-600 dark:text-gray-400">{log.recordedBy}</td>
                          <td className="p-2">
                            <Link
                              href={`/finance/ledger/reports/journal-voucher?ref=${jvRef}`}
                              target="_blank"
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-mono text-[10px] font-bold hover:bg-blue-100 transition"
                              title="View Official Journal Voucher Report"
                            >
                              <FileText className="w-3 h-3" />
                              <span>{jvRef}</span>
                            </Link>
                          </td>
                          <td className="p-2 text-center">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" />
                              CONFIRMED
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TAB 6: SCHEDULE 'C' BUSINESS PROFIT TAX */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "schedule-c" && (
        <div className="space-y-6">
          <div className="p-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl">
            <h2 className="text-base font-bold text-gray-900 dark:text-white">
              Business Profit Tax Assessment (Schedule &apos;C&apos; - 30%)
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              Preliminary annual corporate income tax accrual based on certified gross revenue, allowable construction deductions, and statutory disallowance buffers under Income Tax Proclamation 979/2016.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
              <span className="text-xs font-bold uppercase text-gray-500">Gross Turnover (Revenue)</span>
              <div className="mt-1 text-xl font-bold font-mono text-blue-600">
                ETB {annualRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
              <span className="text-[11px] text-gray-500">Total certified billings YTD</span>
            </div>

            <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
              <span className="text-xs font-bold uppercase text-gray-500">Allowable Expenses</span>
              <div className="mt-1 text-xl font-bold font-mono text-purple-600">
                ETB {annualAllowableExpenses.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
              <span className="text-[11px] text-gray-500">Materials, subcontracts &amp; labor</span>
            </div>

            <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
              <span className="text-xs font-bold uppercase text-gray-500">Taxable Net Profit</span>
              <div className="mt-1 text-xl font-bold font-mono text-gray-900 dark:text-white">
                ETB {taxableProfit.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
              <span className="text-[11px] text-gray-500">Incl. 5% disallowance buffer</span>
            </div>

            <div className="p-4 bg-blue-50/70 dark:bg-blue-950/40 rounded-xl border border-blue-200 dark:border-blue-900 shadow-xs">
              <span className="text-xs font-bold uppercase text-blue-900 dark:text-blue-300">
                Corporate Tax Liability (30%)
              </span>
              <div className="mt-1 text-xl font-bold font-mono text-blue-950 dark:text-blue-200">
                ETB {corporateTaxLiability.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
              <span className="text-[11px] text-blue-700 dark:text-blue-400">Due within 4 months of year end</span>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TAB 7: ETR TERMINAL REGISTRY */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "etr-registry" && (
        <div className="space-y-6">
          <div className="p-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Cpu className="w-5 h-5 text-blue-600" />
                <h2 className="text-base font-bold text-gray-900 dark:text-white">
                  MoREV Directive 1142 Electronic Sales Register Machine (ETR) Network
                </h2>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Official registration under Directive No. 1142/2023 for certified fiscal devices and electronic invoicing nodes.
              </p>
            </div>
            <div className="px-3 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 border border-emerald-500/40 text-xs font-bold font-mono">
              STATUS: ONLINE • SYNCED
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl space-y-2">
              <div className="text-[10px] uppercase font-bold text-gray-500">
                Fiscal Terminal 01 (Head Office)
              </div>
              <div className="font-mono font-bold text-sm text-black dark:text-white">
                FURN: ETR-REV-8839021
              </div>
              <div className="text-xs text-gray-600 dark:text-gray-400">
                Location: Commercial Billing Dept, Bole Addis Ababa
              </div>
              <div className="pt-2 border-t text-[11px] text-emerald-600 font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Transmitting Daily Z-Reports
              </div>
            </div>

            <div className="p-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl space-y-2">
              <div className="text-[10px] uppercase font-bold text-gray-500">
                Fiscal Terminal 02 (Awash Project Site)
              </div>
              <div className="font-mono font-bold text-sm text-black dark:text-white">
                FURN: ETR-REV-8839022
              </div>
              <div className="text-xs text-gray-600 dark:text-gray-400">
                Location: Awash Bridge Project Commercial Office
              </div>
              <div className="pt-2 border-t text-[11px] text-emerald-600 font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Transmitting Daily Z-Reports
              </div>
            </div>

            <div className="p-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl space-y-2">
              <div className="text-[10px] uppercase font-bold text-gray-500">
                Fiscal Terminal 03 (Modjo Expressway Site)
              </div>
              <div className="font-mono font-bold text-sm text-black dark:text-white">
                FURN: ETR-REV-8839023
              </div>
              <div className="text-xs text-gray-600 dark:text-gray-400">
                Location: Modjo Expressway Site Finance Unit
              </div>
              <div className="pt-2 border-t text-[11px] text-emerald-600 font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Transmitting Daily Z-Reports
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* INTERACTIVE MODALS */}
      {/* ------------------------------------------------------------- */}
      <RemittanceModal
        isOpen={remittanceModalOpen}
        onClose={() => setRemittanceModalOpen(false)}
        defaultType={remittanceType}
        defaultMonth={selectedMonth}
        defaultYear={selectedYearEth}
        suggestedAmount={remittanceAmount}
      />

      <PrintablePit01Modal
        isOpen={pitModalOpen}
        onClose={() => setPitModalOpen(false)}
        data={printablePitData}
        companySetting={companySetting}
      />

      <PrintablePen01Modal
        isOpen={penModalOpen}
        onClose={() => setPenModalOpen(false)}
        data={printablePenData}
        companySetting={companySetting}
      />
    </div>
  );
}

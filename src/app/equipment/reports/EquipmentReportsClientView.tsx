"use client";

import React, { useState, useMemo, useTransition } from "react";
import Link from "next/link";
import {
  Wrench,
  Truck,
  Calendar,
  Filter,
  Download,
  Printer,
  Search,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Gauge,
  ShieldCheck,
  Building,
  Plus,
  Layers,
  Fuel,
  FileText,
  DollarSign,
  ChevronRight,
  TrendingUp,
  Activity,
  AlertCircle,
  BarChart3,
  Cpu,
  RefreshCw,
  X,
  FileSpreadsheet,
  Zap,
  Info,
  Car,
} from "lucide-react";
import {
  logEquipmentShiftTelemetry,
  createMaintenanceWorkOrder,
  updateMaintenanceWorkOrder,
  logEquipmentAccident,
  updateEquipmentAccident,
  logEquipmentTire,
  updateEquipmentTire,
  logAuxiliaryRental,
  logServiceVehicleTrip,
  createCannibalizationEntry,
  logEquipmentBreakdown,
  updatePMSchedule,
} from "./actions";
import { registerEquipment } from "@/app/equipment/actions";
import { formatPartsListSummary } from "@/lib/cannibalizationUtils";
import { SearchableSelect } from "@/components/common/SearchableSelect";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import {
  buildStyledExcelXml,
  downloadStyledExcelFile,
  ExcelColumnDef,
} from "@/lib/styledExcelExport";

interface Props {
  initialData: {
    equipments: any[];
    vehicles: any[];
    pmSchedules: any[];
    cannibalizations: any[];
    maintenanceReqs: any[];
    externalOrders: any[];
    accidents: any[];
    tireLogs: any[];
    auxiliaryRentals: any[];
    serviceVehicleRosters: any[];
    rentalAgreements: any[];
    projects: any[];
    nonInventoryPayments: any[];
    purchaseOrders: any[];
    disposalRecords: any[];
  };
}

export default function EquipmentReportsClientView({ initialData }: Props) {
  const settings = useCompanySettings();
  // Main division state: "MAINTENANCE" (Division 1) vs "ADMINISTRATION" (Division 2)
  const [activeDivision, setActiveDivision] = useState<"MAINTENANCE" | "ADMINISTRATION">("MAINTENANCE");

  // Sub-tab selection for Division 1 (Maintenance)
  const [maintenanceSubTab, setMaintenanceSubTab] = useState<
    | "MASTER_LIST"
    | "WORK_ORDERS"
    | "BACK_HISTORY"
    | "PM_SCHEDULE"
    | "BREAKDOWNS"
    | "PERFORMANCE"
    | "CANNIBALIZATION"
    | "LUBRICANTS_FUEL"
    | "REQUISITIONS_BUDGET"
  >("MASTER_LIST");

  // Sub-tab selection for Division 2 (Administration)
  const [adminSubTab, setAdminSubTab] = useState<
    | "DAILY_TELEMETRY"
    | "UTILIZATION_PLAN"
    | "SERVICE_VEHICLES"
    | "TRANSFERS_ARRIVALS"
    | "ACCIDENTS_INSURANCE"
    | "DISPOSAL_PROPOSALS"
    | "RENTAL_ADVANCES"
    | "TIRE_UTILIZATION"
    | "AUXILIARY_EQUIPMENT"
    | "GRAPHIC_ANALYTICS"
  >("DAILY_TELEMETRY");

  // Reporting Frequency: "WEEKLY" | "MONTHLY" | "ANNUAL" | "ALL"
  const [reportingPeriod, setReportingPeriod] = useState<"WEEKLY" | "MONTHLY" | "ANNUAL" | "ALL">("MONTHLY");
  const [selectedProject, setSelectedProject] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Back history machine selector
  const [selectedHistoryMachineId, setSelectedHistoryMachineId] = useState<string>(
    initialData.equipments[0]?.id || ""
  );

  // Modals
  const [activeModal, setActiveModal] = useState<string | null>(null);
  const [selectedRecordForEdit, setSelectedRecordForEdit] = useState<any | null>(null);
  const [isPending, startTransition] = useTransition();
  const [modalError, setModalError] = useState<string | null>(null);

  // Filter calculations based on project and frequency
  const now = new Date();
  const periodCutoff = useMemo(() => {
    if (reportingPeriod === "WEEKLY") {
      const d = new Date();
      d.setDate(d.getDate() - 7);
      return d;
    }
    if (reportingPeriod === "MONTHLY") {
      const d = new Date();
      d.setMonth(d.getMonth() - 1);
      return d;
    }
    if (reportingPeriod === "ANNUAL") {
      const d = new Date();
      d.setFullYear(d.getFullYear() - 1);
      return d;
    }
    return new Date(2000, 0, 1);
  }, [reportingPeriod]);

  // Filtered Equipment List
  const filteredEquipments = useMemo(() => {
    return initialData.equipments.filter((eq) => {
      const matchesSearch =
        eq.equipmentCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
        eq.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (eq.plateNumber && eq.plateNumber.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (eq.brand && eq.brand.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (eq.model && eq.model.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesProject =
        selectedProject === "ALL" ||
        (eq.deployments && eq.deployments[0]?.projectId === selectedProject);

      return matchesSearch && matchesProject;
    });
  }, [initialData.equipments, searchQuery, selectedProject]);

  // Aggregate Metrics
  const metrics = useMemo(() => {
    const totalFleet = initialData.equipments.length + initialData.vehicles.length;
    const availableCount = initialData.equipments.filter((e) => e.status === "AVAILABLE").length;
    const deployedCount = initialData.equipments.filter((e) => e.status === "DEPLOYED").length;
    const maintenanceCount = initialData.equipments.filter((e) => e.status === "MAINTENANCE").length;

    let totalWorkingHours = 0;
    let totalIdleHours = 0;
    let totalBreakdownHours = 0;
    let totalFuelLiters = 0;

    initialData.equipments.forEach((eq) => {
      eq.shiftLogs?.forEach((log: any) => {
        const logDate = new Date(log.logDate);
        if (logDate >= periodCutoff) {
          totalWorkingHours += Number(log.workingHours || 0);
          totalIdleHours += Number(log.idleHours || 0);
          totalBreakdownHours += Number(log.breakdownHours || 0);
          totalFuelLiters += Number(log.fuelLiters || 0);
        }
      });
    });

    const operatingTotal = totalWorkingHours + totalBreakdownHours;
    const availabilityRate =
      operatingTotal > 0
        ? (totalWorkingHours / operatingTotal) * 100
        : totalFleet > 0
        ? ((totalFleet - maintenanceCount) / totalFleet) * 100
        : 0;
    const utilizationTotal = totalWorkingHours + totalIdleHours + totalBreakdownHours;
    const utilizationRate =
      utilizationTotal > 0
        ? (totalWorkingHours / utilizationTotal) * 100
        : totalFleet > 0
        ? (deployedCount / totalFleet) * 100
        : 0;

    const totalAccidents = initialData.accidents.length;
    const openAccidents = initialData.accidents.filter((a) => a.status !== "RESOLVED" && a.status !== "CLOSED").length;

    // Maintenance Costs
    let totalLaborCost = 0;
    let totalPartsCost = 0;
    let totalOutsourceCost = 0;

    initialData.equipments.forEach((eq) => {
      eq.jobCards?.forEach((jc: any) => {
        totalLaborCost += Number(jc.laborCost || 0);
        totalPartsCost += Number(jc.partsCost || 0);
        totalOutsourceCost += Number(jc.outsourcedCost || 0);
      });
    });

    const totalMaintenanceCost = totalLaborCost + totalPartsCost + totalOutsourceCost;

    return {
      totalFleet,
      availableCount,
      deployedCount,
      maintenanceCount,
      totalWorkingHours,
      totalIdleHours,
      totalBreakdownHours,
      totalFuelLiters,
      availabilityRate: availabilityRate.toFixed(1),
      utilizationRate: utilizationRate.toFixed(1),
      totalAccidents,
      openAccidents,
      totalLaborCost,
      totalPartsCost,
      totalOutsourceCost,
      totalMaintenanceCost,
    };
  }, [initialData, periodCutoff]);

  // Selected Back History Machine
  const selectedHistoryMachine = useMemo(() => {
    return initialData.equipments.find((e) => e.id === selectedHistoryMachineId) || initialData.equipments[0];
  }, [initialData.equipments, selectedHistoryMachineId]);

  // CSV Export utility
  const handleExportCSV = (data: any[], filename: string) => {
    if (!data || data.length === 0) {
      alert("No data available to export.");
      return;
    }
    const headers = Object.keys(data[0]).filter((k) => typeof data[0][k] !== "object");
    const csvRows = [headers.join(",")];

    data.forEach((row) => {
      const values = headers.map((header) => {
        const val = row[header];
        if (val === null || val === undefined) return '""';
        return `"${String(val).replace(/"/g, '""')}"`;
      });
      csvRows.push(values.join(","));
    });

    const blob = new Blob([csvRows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `${filename}_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Designed Excel Export utility
  const handleExportStyledExcel = () => {
    if (!filteredEquipments || filteredEquipments.length === 0) {
      alert("No equipment records to export.");
      return;
    }
    const timestamp = new Date().toISOString().split("T")[0];
    const columns: ExcelColumnDef[] = [
      { header: "Equipment Code", subHeader: "የመለያ ቁጥር", align: "center", width: "120px" },
      { header: "Equipment Name & Spec", subHeader: "የመሣሪያው ስም", align: "left", width: "220px" },
      { header: "Brand & Model", subHeader: "ሞዴል / ብራንድ", align: "left", width: "160px" },
      { header: "Plate / Serial №", subHeader: "ሰሌዳ / ሴሪያል ቁጥር", align: "center", width: "130px" },
      { header: "Category", subHeader: "ምድብ", align: "center", width: "120px" },
      { header: "Engine №", subHeader: "የሞተር ቁጥር", align: "left", width: "130px" },
      { header: "Chassis №", subHeader: "የሻሲ ቁጥር", align: "left", width: "140px" },
      { header: "Mfg Year", subHeader: "የተመረተበት ዓ.ም", align: "center", format: "number", width: "80px" },
      { header: "Capacity", subHeader: "አቅም", align: "center", width: "100px" },
      { header: "Fuel Type", subHeader: "የነዳጅ ዓይነት", align: "center", width: "90px" },
      { header: "Operating Status", subHeader: "የሥራ ሁኔታ", align: "center", width: "110px" },
      { header: "Assigned Project / Site", subHeader: "የተመደበበት ፕሮጀክት", align: "left", width: "180px" },
    ];

    const rows = filteredEquipments.map((eq) => {
      const activeDeployment = eq.deployments?.[0];
      const projectName = activeDeployment?.project?.name || "Central Yard";
      return [
        eq.equipmentCode,
        eq.name,
        `${eq.brand || "-"} ${eq.model || ""}`.trim(),
        eq.plateNumber || eq.serialNumber || "-",
        eq.category,
        eq.engineNumber || "-",
        eq.chassisNumber || "-",
        eq.manufacturingYear || "-",
        eq.capacity || "-",
        eq.fuelType || "DIESEL",
        eq.status,
        projectName,
      ];
    });

    const xml = buildStyledExcelXml({
      filename: `TNT_EAMD_Master_Register_${timestamp}.xls`,
      sheetName: "Equipment Master",
      companySettings: settings,
      documentNo: "OF/AGA/EAMD/001",
      issueNo: "1",
      securityProtocol: "CONTROLLED ASSET REGISTER",
      title: "OFFICIAL HEAVY EQUIPMENT & MACHINERY MASTER REGISTER (የከባድ መሣሪያዎች ዋና መዝገብ)",
      subtitle: "EAMD Division • Master Fleet Asset & Deployment Dossier",
      filterSummary: `Division: ${activeDivision} • Filter: ${selectedProject === "ALL" ? "All Projects" : selectedProject} • Records: ${filteredEquipments.length}`,
      columns,
      rows,
      totals: {
        labelColumnSpan: 4,
        values: [
          `Total Registered Assets: ${filteredEquipments.length}`,
          "-", "-", "-", "-", "-", "-", "-"
        ],
      },
      signOffs: [
        { title: "Prepared By", amharicTitle: "አዘጋጅ", name: "EAMD Equipment Officer", date: timestamp },
        { title: "Reviewed By", amharicTitle: "ተቆጣጣሪ", name: "EAMD Maintenance Engineer", date: timestamp },
        { title: "Approved By", amharicTitle: "አጽዳቂ", name: "Head, EAMD Division", date: timestamp },
      ],
      printOrientation: "Landscape",
    });

    downloadStyledExcelFile(xml, `TNT_EAMD_Master_Register_${timestamp}.xls`);
  };

  // Generic form submission handler
  const handleFormAction = async (actionFn: (fd: FormData) => Promise<{ success: boolean; message?: string }>, e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setModalError(null);
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await actionFn(formData);
      if (res.success) {
        setActiveModal(null);
        setSelectedRecordForEdit(null);
      } else {
        setModalError(res.message || "Operation failed.");
      }
    });
  };

  return (
    <div className="space-y-6 pb-20">
      {/* ============================================================ */}
      {/* 1. OFFICIAL TNT HEADER & DIVISION SWITCHER */}
      {/* ============================================================ */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
        {/* Document Header Bar */}
        <div className="bg-linear-to-r from-blue-900 via-slate-900 to-indigo-950 p-6 text-white relative">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
            <div className="flex items-center space-x-4">
              <div className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center shrink-0 shadow-inner">
                <Truck className="w-8 h-8 text-blue-300" />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-blue-500/30 text-blue-200 border border-blue-400/30">
                    OF/TNT/EAMD/CMD-01
                  </span>
                  <span className="text-[11px] font-semibold text-blue-200/80">
                    ኢትዮጵያ • ETHIOPIA
                  </span>
                </div>
                <h1 className="text-xl lg:text-2xl font-black tracking-tight text-white flex items-center gap-2">
                  {settings.companyNameAm || "ቲኤንቲ ኮንስትራክሽንና ንግድ ሥራዎች"}
                  <span className="text-blue-300 text-sm font-normal">| {settings.companyNameEn || "TNT CONSTRUCTION & TRADING"}</span>
                </h1>
                <p className="text-xs text-blue-100/90 mt-0.5 font-medium">
                  Equipment Maintenance & Administration Division (EAMD) — Command & Comprehensive Reporting Center
                </p>
              </div>
            </div>

            {/* Quick Actions & Print */}
            <div className="flex flex-wrap items-center gap-2 self-end lg:self-center">
              <Link
                href="/equipment/maintenance/reports/of-012"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600/90 hover:bg-blue-600 border border-blue-400/30 text-xs font-semibold text-white transition-colors cursor-pointer shadow-xs"
                title="Weekly Equipment Utilization, Fuel & Productivity Summary (OF/TNT/ECD/012)"
              >
                <Gauge className="w-3.5 h-3.5" />
                <span>Weekly OF-012 Summary</span>
              </Link>
              <Link
                href={`/equipment/reports/print?period=${reportingPeriod.toLowerCase()}${selectedProject !== "ALL" ? `&projectId=${selectedProject}` : ""}`}
                target="_blank"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold text-white transition-colors cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Official Dossier (A4)</span>
              </Link>
              <button
                type="button"
                onClick={handleExportStyledExcel}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-xs font-semibold text-white shadow-sm transition-colors cursor-pointer"
                title="Export official designed Excel spreadsheet with corporate letterhead, formatting, borders, and print layout"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Export Designed Excel</span>
              </button>
              <button
                type="button"
                onClick={() => handleExportCSV(filteredEquipments, "TNT_EAMD_Master_Register")}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold text-slate-100 transition-colors cursor-pointer"
                title="Export raw CSV"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV</span>
              </button>
            </div>
          </div>
        </div>

        {/* Global Controls Filter Bar */}
        <div className="p-4 bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          {/* Executive Division Switcher */}
          <div className="inline-flex p-1 rounded-xl bg-slate-200/80 dark:bg-slate-800 border border-slate-300 dark:border-slate-700/80">
            <button
              onClick={() => setActiveDivision("MAINTENANCE")}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeDivision === "MAINTENANCE"
                  ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
              }`}
            >
              <Wrench className="w-4 h-4" />
              <span>1. Equipment Maintenance Division (የጥገና መምሪያ)</span>
            </button>
            <button
              onClick={() => setActiveDivision("ADMINISTRATION")}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeDivision === "ADMINISTRATION"
                  ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
              }`}
            >
              <Truck className="w-4 h-4" />
              <span>2. Equipment Administration Division (የአስተዳደር መምሪያ)</span>
            </button>
          </div>

          {/* Reporting Frequency & Filters */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Reporting Period Switcher */}
            <div className="flex items-center gap-1 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg p-0.5 text-xs font-semibold">
              <button
                onClick={() => setReportingPeriod("WEEKLY")}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  reportingPeriod === "WEEKLY"
                    ? "bg-blue-600 text-white"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                }`}
              >
                Weekly
              </button>
              <button
                onClick={() => setReportingPeriod("MONTHLY")}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  reportingPeriod === "MONTHLY"
                    ? "bg-blue-600 text-white"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                }`}
              >
                Monthly
              </button>
              <button
                onClick={() => setReportingPeriod("ANNUAL")}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  reportingPeriod === "ANNUAL"
                    ? "bg-blue-600 text-white"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                }`}
              >
                Annual
              </button>
              <button
                onClick={() => setReportingPeriod("ALL")}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  reportingPeriod === "ALL"
                    ? "bg-blue-600 text-white"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                }`}
              >
                All Time
              </button>
            </div>

            {/* Project Site Selector */}
            <div className="flex items-center gap-1.5 min-w-56">
              <Building className="w-4 h-4 text-slate-400 shrink-0" />
              <div className="flex-1">
                <SearchableSelect
                  options={[
                    { value: "ALL", label: "All Project Sites & Central Yard" },
                    ...initialData.projects.map((p) => ({
                      value: p.id,
                      label: `${p.code} - ${p.name}`,
                    })),
                  ]}
                  value={selectedProject}
                  onChange={setSelectedProject}
                  placeholder="Filter by Project..."
                  size="sm"
                  allowCustom={false}
                  clearable={false}
                />
              </div>
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                placeholder="Search Plate, Code, Model..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-blue-500 w-44"
              />
            </div>
          </div>
        </div>

        {/* 6 Executive Telemetry & Financial Metric Cards */}
        <div className="p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 bg-white dark:bg-slate-900">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Total Fleet</span>
            <span className="text-xl font-black text-slate-900 dark:text-white mt-1 block">
              {metrics.totalFleet}
            </span>
            <span className="text-[10px] text-emerald-600 font-semibold block mt-0.5">
              {metrics.deployedCount} Deployed &bull; {metrics.availableCount} Yard
            </span>
          </div>

          <div className="p-3 rounded-xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200/60 dark:border-blue-900/40">
            <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 block">
              Mechanical Availability
            </span>
            <span className="text-xl font-black text-blue-950 dark:text-blue-100 mt-1 block">
              {metrics.availabilityRate}%
            </span>
            <span className="text-[10px] text-blue-700 dark:text-blue-300 font-semibold block mt-0.5">
              Target: &ge; 90.0%
            </span>
          </div>

          <div className="p-3 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-900/40">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 block">
              Operational Utilization
            </span>
            <span className="text-xl font-black text-emerald-950 dark:text-emerald-100 mt-1 block">
              {metrics.utilizationRate}%
            </span>
            <span className="text-[10px] text-emerald-700 dark:text-emerald-300 font-semibold block mt-0.5">
              {metrics.totalWorkingHours.toLocaleString()} Effective Hrs
            </span>
          </div>

          <div className="p-3 rounded-xl bg-rose-50/60 dark:bg-rose-950/30 border border-rose-200/60 dark:border-rose-900/40">
            <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400 block">
              Active Down / Breakdowns
            </span>
            <span className="text-xl font-black text-rose-950 dark:text-rose-100 mt-1 block">
              {metrics.maintenanceCount}
            </span>
            <span className="text-[10px] text-rose-700 dark:text-rose-300 font-semibold block mt-0.5">
              {metrics.totalBreakdownHours.toLocaleString()} Total Down Hrs
            </span>
          </div>

          <div className="p-3 rounded-xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-900/40">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 block">
              Fuel Consumption
            </span>
            <span className="text-xl font-black text-amber-950 dark:text-amber-100 mt-1 block truncate">
              {metrics.totalFuelLiters.toLocaleString()} L
            </span>
            <span className="text-[10px] text-amber-700 dark:text-amber-300 font-semibold block mt-0.5 truncate">
              Gas Oil (Diesel) Burn
            </span>
          </div>

          <div className="p-3 rounded-xl bg-purple-50/60 dark:bg-purple-950/30 border border-purple-200/60 dark:border-purple-900/40">
            <span className="text-[10px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400 block">
              Maintenance Spend
            </span>
            <span className="text-xl font-black text-purple-950 dark:text-purple-100 mt-1 block truncate">
              {(metrics.totalMaintenanceCost / 1000).toFixed(0)}k ETB
            </span>
            <span className="text-[10px] text-purple-700 dark:text-purple-300 font-semibold block mt-0.5 truncate">
              Parts, In-house & Outsource
            </span>
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* 2. DIVISION 1: EQUIPMENT MAINTENANCE NAVIGATION & VIEWS */}
      {/* ============================================================ */}
      {activeDivision === "MAINTENANCE" && (
        <div className="space-y-4">
          {/* Maintenance Sub-Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700">
            {[
              { id: "MASTER_LIST", label: "Master List Report", icon: Truck },
              { id: "WORK_ORDERS", label: "Sequential Work Orders", icon: Wrench },
              { id: "BACK_HISTORY", label: "360° Back History Card", icon: Activity },
              { id: "PM_SCHEDULE", label: "PM Schedule & Plan", icon: Clock },
              { id: "BREAKDOWNS", label: "Breakdowns & Downtime", icon: AlertTriangle },
              { id: "PERFORMANCE", label: "Technical Performance", icon: Gauge },
              { id: "CANNIBALIZATION", label: "Cannibalization Register", icon: Layers },
              { id: "LUBRICANTS_FUEL", label: "Lubricants & Fuel", icon: Fuel },
              { id: "REQUISITIONS_BUDGET", label: "Requisitions & Budget", icon: DollarSign },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setMaintenanceSubTab(tab.id as any)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    maintenanceSubTab === tab.id
                      ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* TAB 1: MASTER LIST REPORT */}
          {maintenanceSubTab === "MASTER_LIST" && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
              <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-800/40">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Truck className="w-4 h-4 text-blue-600" />
                    Equipment & Machinery Master List Report (የማሽነሪዎች ዋና ዝርዝር ሪፖርት)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Comprehensive full technical data register (Brand, Model, S/No, Engine, Chassis, Year, Fuel, Ownership)
                  </p>
                </div>
                <button
                  onClick={() => setActiveModal("ADD_EQUIPMENT_QUICK")}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white shadow-xs cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Register Equipment (Full Data)</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/80 text-[10px] uppercase font-bold text-slate-500 tracking-wider border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="py-3 px-3">Asset Code</th>
                      <th className="py-3 px-3">Make & Model</th>
                      <th className="py-3 px-3">Plate / Serial</th>
                      <th className="py-3 px-3">Category</th>
                      <th className="py-3 px-3">Engine No.</th>
                      <th className="py-3 px-3">Chassis No.</th>
                      <th className="py-3 px-3">Year</th>
                      <th className="py-3 px-3">Capacity</th>
                      <th className="py-3 px-3">Fuel</th>
                      <th className="py-3 px-3">Ownership</th>
                      <th className="py-3 px-3">Current Location</th>
                      <th className="py-3 px-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium text-slate-700 dark:text-slate-300">
                    {filteredEquipments.map((eq) => {
                      const activeDeployment = eq.deployments?.[0];
                      return (
                        <tr key={eq.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors">
                          <td className="py-2.5 px-3 font-mono font-bold text-blue-600 dark:text-blue-400">
                            {eq.equipmentCode}
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="font-bold text-slate-900 dark:text-white block">{eq.name}</span>
                            <span className="text-[10px] text-slate-400">{eq.brand || "—"} &bull; {eq.model || "—"}</span>
                          </td>
                          <td className="py-2.5 px-3 font-mono font-semibold">
                            {eq.plateNumber || eq.serialNumber || "—"}
                          </td>
                          <td className="py-2.5 px-3">{eq.category}</td>
                          <td className="py-2.5 px-3 font-mono text-[11px]">{eq.engineNumber || "—"}</td>
                          <td className="py-2.5 px-3 font-mono text-[11px] truncate max-w-28">{eq.chassisNumber || "—"}</td>
                          <td className="py-2.5 px-3 font-semibold">{eq.manufacturingYear || "—"}</td>
                          <td className="py-2.5 px-3">{eq.capacity || "—"}</td>
                          <td className="py-2.5 px-3">
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono">
                              {eq.fuelType || "DIESEL"}
                            </span>
                          </td>
                          <td className="py-2.5 px-3">
                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                              eq.ownership === "RENTED"
                                ? "bg-purple-50 text-purple-700 border border-purple-200"
                                : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            }`}>
                              {eq.ownership || "OWNED"}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-[11px]">
                            {activeDeployment ? (
                              <span className="text-blue-700 dark:text-blue-300 font-semibold">
                                {activeDeployment.project?.name || "Active Site"}
                              </span>
                            ) : (
                              <span className="text-slate-400">Central Yard / Depot</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              eq.status === "AVAILABLE"
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : eq.status === "DEPLOYED"
                                ? "bg-blue-50 text-blue-700 border border-blue-200"
                                : eq.status === "MAINTENANCE"
                                ? "bg-rose-50 text-rose-700 border border-rose-200"
                                : "bg-slate-100 text-slate-700"
                            }`}>
                              {eq.status}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: SEQUENTIAL WORK ORDER REPORT */}
          {maintenanceSubTab === "WORK_ORDERS" && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
              <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-800/40">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Wrench className="w-4 h-4 text-blue-600" />
                    Work Order Sequential Report (የሥራ ትዕዛዝ ቅደም ተከተል ሪፖርት እስከ መዘጋት)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Sequentially tracked Job Cards from issuance to closing with labor, parts, and outsource settlement
                  </p>
                </div>
                <button
                  onClick={() => setActiveModal("GENERATE_WORK_ORDER")}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white shadow-xs cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Generate Sequential Work Order</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/80 text-[10px] uppercase font-bold text-slate-500 tracking-wider border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="py-3 px-3">Job Number</th>
                      <th className="py-3 px-3">Equipment / Vehicle</th>
                      <th className="py-3 px-3">Date Issued</th>
                      <th className="py-3 px-3">Complaint / Defect Scope</th>
                      <th className="py-3 px-3">Assigned Mechanic</th>
                      <th className="py-3 px-3">Labor Cost</th>
                      <th className="py-3 px-3">Parts Cost</th>
                      <th className="py-3 px-3">Outsource</th>
                      <th className="py-3 px-3">Total Cost</th>
                      <th className="py-3 px-3">Payment Method</th>
                      <th className="py-3 px-3 text-center">Status</th>
                      <th className="py-3 px-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium text-slate-700 dark:text-slate-300">
                    {initialData.equipments.flatMap((e) =>
                      (e.jobCards || []).map((jc: any) => ({ ...jc, equipmentCode: e.equipmentCode, equipmentName: e.name }))
                    ).map((jc: any) => (
                      <tr key={jc.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors">
                        <td className="py-2.5 px-3 font-mono font-bold text-blue-600 dark:text-blue-400">
                          {jc.jobNumber}
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="font-bold text-slate-900 dark:text-white block">{jc.equipmentCode}</span>
                          <span className="text-[10px] text-slate-400 truncate block max-w-40">{jc.equipmentName}</span>
                        </td>
                        <td className="py-2.5 px-3">{new Date(jc.issueDate).toLocaleDateString()}</td>
                        <td className="py-2.5 px-3 max-w-56 truncate">{jc.complaint}</td>
                        <td className="py-2.5 px-3">{jc.mechanicName || "Workshop Crew"}</td>
                        <td className="py-2.5 px-3 font-mono">{Number(jc.laborCost || 0).toLocaleString()}</td>
                        <td className="py-2.5 px-3 font-mono">{Number(jc.partsCost || 0).toLocaleString()}</td>
                        <td className="py-2.5 px-3 font-mono">{Number(jc.outsourcedCost || 0).toLocaleString()}</td>
                        <td className="py-2.5 px-3 font-mono font-bold text-slate-900 dark:text-white">
                          {Number(jc.totalCost || 0).toLocaleString()} ETB
                        </td>
                        <td className="py-2.5 px-3 text-[11px]">{jc.paymentMethod || "DIRECT_STORE"}</td>
                        <td className="py-2.5 px-3 text-center">
                          <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            jc.status === "CLOSED" || jc.status === "COMPLETED"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : jc.status === "IN_PROGRESS"
                              ? "bg-amber-50 text-amber-700 border border-amber-200"
                              : "bg-blue-50 text-blue-700 border border-blue-200"
                          }`}>
                            {jc.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <button
                            onClick={() => {
                              setSelectedRecordForEdit(jc);
                              setActiveModal("UPDATE_WORK_ORDER");
                            }}
                            className="text-xs text-blue-600 hover:text-blue-800 font-semibold cursor-pointer"
                          >
                            Update / Close
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: EQUIPMENT BACK HISTORY REPORT (360° LIFECYCLE) */}
          {maintenanceSubTab === "BACK_HISTORY" && (
            <div className="space-y-4">
              {/* Machine Selector */}
              <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center space-x-3">
                  <div className="p-2.5 bg-blue-50 dark:bg-blue-900/40 rounded-xl text-blue-600">
                    <Activity className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Equipment Back History Dossier (የማሽነሪ የኋላ ታሪክና የህይወት ዑደት ሰነድ)
                    </h3>
                    <p className="text-xs text-slate-500">
                      Select any machine to view complete chronological telemetry, job cards, breakdowns, parts, and costs
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 min-w-72">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 shrink-0">Select Machine:</span>
                  <div className="flex-1">
                    <SearchableSelect
                      options={initialData.equipments.map((e) => ({
                        value: e.id,
                        label: `${e.equipmentCode} — ${e.name}`,
                        subLabel: e.plateNumber || "No Plate",
                      }))}
                      value={selectedHistoryMachineId}
                      onChange={setSelectedHistoryMachineId}
                      placeholder="Search machine code or plate..."
                      size="sm"
                      allowCustom={false}
                      clearable={false}
                    />
                  </div>
                </div>
              </div>

              {selectedHistoryMachine && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  {/* Left Column: Machine Specs Card */}
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
                          {selectedHistoryMachine.equipmentCode}
                        </span>
                        <h4 className="text-base font-black text-slate-900 dark:text-white mt-1.5">
                          {selectedHistoryMachine.name}
                        </h4>
                        <p className="text-xs text-slate-500">{selectedHistoryMachine.category}</p>
                      </div>
                      <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${
                        selectedHistoryMachine.status === "AVAILABLE"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : selectedHistoryMachine.status === "DEPLOYED"
                          ? "bg-blue-50 text-blue-700 border border-blue-200"
                          : "bg-rose-50 text-rose-700 border border-rose-200"
                      }`}>
                        {selectedHistoryMachine.status}
                      </span>
                    </div>

                    <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Brand / Make:</span>
                        <span className="font-semibold text-slate-900 dark:text-white">{selectedHistoryMachine.brand || "—"}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Model:</span>
                        <span className="font-semibold text-slate-900 dark:text-white">{selectedHistoryMachine.model || "—"}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Plate Number:</span>
                        <span className="font-mono font-bold text-slate-900 dark:text-white">{selectedHistoryMachine.plateNumber || "—"}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Serial No. (S/No):</span>
                        <span className="font-mono text-slate-900 dark:text-white">{selectedHistoryMachine.serialNumber || "—"}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Engine Number:</span>
                        <span className="font-mono text-slate-900 dark:text-white">{selectedHistoryMachine.engineNumber || "—"}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Chassis Number:</span>
                        <span className="font-mono text-slate-900 dark:text-white truncate max-w-36">{selectedHistoryMachine.chassisNumber || "—"}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Manufacturing Year:</span>
                        <span className="font-semibold text-slate-900 dark:text-white">{selectedHistoryMachine.manufacturingYear || "—"}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Fuel Type:</span>
                        <span className="font-semibold text-slate-900 dark:text-white">{selectedHistoryMachine.fuelType || "DIESEL"}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Ownership:</span>
                        <span className="font-semibold text-emerald-600">{selectedHistoryMachine.ownership || "OWNED"}</span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                      <span className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
                        Active Project Deployment
                      </span>
                      {selectedHistoryMachine.deployments?.[0] ? (
                        <div className="p-2.5 rounded-lg bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 text-xs">
                          <span className="font-bold text-blue-900 dark:text-blue-200 block">
                            {selectedHistoryMachine.deployments[0].project?.name}
                          </span>
                          <span className="text-[11px] text-blue-700 dark:text-blue-300 block">
                            Deploy Date: {new Date(selectedHistoryMachine.deployments[0].deployDate).toLocaleDateString()}
                          </span>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400 italic">No active site deployment. Staged in Central Yard.</p>
                      )}
                    </div>
                  </div>

                  {/* Middle & Right Column: Historical Chronology & Work Orders */}
                  <div className="lg:col-span-2 space-y-4">
                    {/* Recent Work Orders for this Machine */}
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-3 flex items-center justify-between">
                        <span className="flex items-center gap-1.5">
                          <Wrench className="w-4 h-4 text-blue-600" />
                          Historical Job Cards & Work Orders ({selectedHistoryMachine.jobCards?.length || 0})
                        </span>
                      </h4>
                      {selectedHistoryMachine.jobCards && selectedHistoryMachine.jobCards.length > 0 ? (
                        <div className="space-y-2">
                          {selectedHistoryMachine.jobCards.map((jc: any) => (
                            <div key={jc.id} className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200/80 dark:border-slate-700/60 flex items-center justify-between text-xs">
                              <div>
                                <span className="font-mono font-bold text-blue-600 block">{jc.jobNumber}</span>
                                <span className="font-medium text-slate-800 dark:text-slate-200">{jc.complaint}</span>
                                <span className="text-[10px] text-slate-400 block mt-0.5">
                                  Mechanic: {jc.mechanicName || "Team"} &bull; Date: {new Date(jc.issueDate).toLocaleDateString()}
                                </span>
                              </div>
                              <div className="text-right">
                                <span className="font-mono font-bold text-slate-900 dark:text-white block">
                                  {Number(jc.totalCost || 0).toLocaleString()} ETB
                                </span>
                                <span className={`inline-block px-2 py-0.5 text-[9px] font-bold rounded-full ${
                                  jc.status === "CLOSED" ? "bg-emerald-100 text-emerald-800" : "bg-blue-100 text-blue-800"
                                }`}>
                                  {jc.status}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400 italic">No job cards recorded for this machine.</p>
                      )}
                    </div>

                    {/* Breakdown & Downtime History */}
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-3 flex items-center justify-between">
                        <span className="flex items-center gap-1.5">
                          <AlertTriangle className="w-4 h-4 text-rose-600" />
                          Breakdown Incidents & Remedial Actions ({selectedHistoryMachine.breakdownReports?.length || 0})
                        </span>
                      </h4>
                      {selectedHistoryMachine.breakdownReports && selectedHistoryMachine.breakdownReports.length > 0 ? (
                        <div className="space-y-2">
                          {selectedHistoryMachine.breakdownReports.map((br: any) => (
                            <div key={br.id} className="p-3 bg-rose-50/50 dark:bg-rose-950/20 rounded-xl border border-rose-200/60 dark:border-rose-900/40 text-xs flex items-center justify-between">
                              <div>
                                <span className="font-bold text-rose-900 dark:text-rose-200 block">{br.reasonOfDown}</span>
                                <span className="text-slate-600 dark:text-slate-400 block mt-0.5">Action: {br.actionTaken}</span>
                                <span className="text-[10px] text-slate-400 block">
                                  Location: {br.location} &bull; Down: {new Date(br.downDate).toLocaleDateString()}
                                </span>
                              </div>
                              <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-rose-100 text-rose-800">
                                {br.repairStatus}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400 italic">No recorded breakdown events on file.</p>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: PREVENTIVE MAINTENANCE SCHEDULE (PM) */}
          {maintenanceSubTab === "PM_SCHEDULE" && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
              <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-800/40">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Clock className="w-4 h-4 text-blue-600" />
                    Preventive Maintenance Schedule & Plan (OF/TNT/EAMD/074)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Standard intervals: Service A (250h), Service B (500h), Service C (1000h), Service D (2000h)
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold px-2 py-1 rounded bg-amber-100 text-amber-800 font-mono">
                    Alarm: Check Due Soon
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/80 text-[10px] uppercase font-bold text-slate-500 tracking-wider border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="py-3 px-3">Item №</th>
                      <th className="py-3 px-3">Category</th>
                      <th className="py-3 px-3">Equipment / Make</th>
                      <th className="py-3 px-3">Plate / Serial</th>
                      <th className="py-3 px-3">Location</th>
                      <th className="py-3 px-3">Last Service</th>
                      <th className="py-3 px-3">Last Type</th>
                      <th className="py-3 px-3">Current Meter</th>
                      <th className="py-3 px-3">Next Service</th>
                      <th className="py-3 px-3">Next Type</th>
                      <th className="py-3 px-3">Remaining</th>
                      <th className="py-3 px-3 text-center">Status</th>
                      <th className="py-3 px-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium text-slate-700 dark:text-slate-300">
                    {initialData.pmSchedules.map((pm: any) => {
                      const remaining = Number(pm.remainingReading || (Number(pm.nextServiceReading || 0) - Number(pm.currentReading || 0)));
                      const isDueSoon = remaining <= 50 && remaining > 0;
                      const isOverdue = remaining <= 0;
                      return (
                        <tr key={pm.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors">
                          <td className="py-2.5 px-3 font-mono font-bold">{pm.itemNo}</td>
                          <td className="py-2.5 px-3">{pm.scheduleCategory}</td>
                          <td className="py-2.5 px-3">
                            <span className="font-bold text-slate-900 dark:text-white block">{pm.equipmentType}</span>
                            <span className="text-[10px] text-slate-400">{pm.make} {pm.model}</span>
                          </td>
                          <td className="py-2.5 px-3 font-mono font-bold">{pm.plateOrSerialNo}</td>
                          <td className="py-2.5 px-3">{pm.location || "Central Depot"}</td>
                          <td className="py-2.5 px-3 font-mono">{Number(pm.lastServiceReading || 0).toLocaleString()}</td>
                          <td className="py-2.5 px-3 font-bold text-blue-600">{pm.lastServiceType || "A"}</td>
                          <td className="py-2.5 px-3 font-mono font-bold">{Number(pm.currentReading || 0).toLocaleString()}</td>
                          <td className="py-2.5 px-3 font-mono">{Number(pm.nextServiceReading || 0).toLocaleString()}</td>
                          <td className="py-2.5 px-3 font-bold text-purple-600">{pm.nextServiceType || "B"}</td>
                          <td className={`py-2.5 px-3 font-mono font-bold ${
                            isOverdue ? "text-rose-600 animate-pulse" : isDueSoon ? "text-amber-600" : "text-emerald-600"
                          }`}>
                            {remaining.toLocaleString()} Hrs
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              isOverdue
                                ? "bg-rose-100 text-rose-800 border border-rose-300"
                                : isDueSoon
                                ? "bg-amber-100 text-amber-800 border border-amber-300"
                                : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            }`}>
                              {isOverdue ? "OVERDUE" : isDueSoon ? "DUE SOON" : "ON SCHEDULE"}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <button
                              onClick={() => {
                                setSelectedRecordForEdit(pm);
                                setActiveModal("UPDATE_PM_MODAL");
                              }}
                              className="text-xs text-blue-600 hover:text-blue-800 font-semibold cursor-pointer"
                            >
                              Log Service
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 5: BREAKDOWNS, FREQUENCY & DOWNTIME */}
          {maintenanceSubTab === "BREAKDOWNS" && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
                <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-800/40">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-rose-600" />
                      Breakdown Report, Downtime & Frequency (OF/TNT/EAMD/030)
                    </h3>
                    <p className="text-xs text-slate-500">
                      Tracking reasons of down, garage actions, workshop locations, and repair lead time
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveModal("LOG_BREAKDOWN")}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-xs font-semibold text-white shadow-xs cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Log Breakdown Incident</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800/80 text-[10px] uppercase font-bold text-slate-500 tracking-wider border-b border-slate-200 dark:border-slate-700">
                      <tr>
                        <th className="py-3 px-3">Report №</th>
                        <th className="py-3 px-3">Equipment / Vehicle</th>
                        <th className="py-3 px-3">Plate No.</th>
                        <th className="py-3 px-3">Down Date</th>
                        <th className="py-3 px-3">Reason of Down</th>
                        <th className="py-3 px-3">Action Taken</th>
                        <th className="py-3 px-3">Workshop Location</th>
                        <th className="py-3 px-3 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium text-slate-700 dark:text-slate-300">
                      {initialData.equipments.flatMap((e) => e.breakdownReports || []).map((br: any) => (
                        <tr key={br.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors">
                          <td className="py-2.5 px-3 font-mono font-bold text-slate-500">{br.reportNo}</td>
                          <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white">{br.equipmentType}</td>
                          <td className="py-2.5 px-3 font-mono font-bold text-blue-600">{br.plateNo}</td>
                          <td className="py-2.5 px-3">{new Date(br.downDate).toLocaleDateString()}</td>
                          <td className="py-2.5 px-3 max-w-56 truncate">{br.reasonOfDown}</td>
                          <td className="py-2.5 px-3 max-w-56 truncate">{br.actionTaken}</td>
                          <td className="py-2.5 px-3 font-semibold">{br.location}</td>
                          <td className="py-2.5 px-3 text-center">
                            <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              br.repairStatus === "REPAIRED"
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : br.repairStatus === "UNDER_MAINTENANCE"
                                ? "bg-amber-50 text-amber-700 border border-amber-200"
                                : "bg-rose-50 text-rose-700 border border-rose-200"
                            }`}>
                              {br.repairStatus}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: TECHNICAL PERFORMANCE REPORT */}
          {maintenanceSubTab === "PERFORMANCE" && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs">
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-2">
                  <Gauge className="w-5 h-5 text-blue-600" />
                  Technical Performance & Reliability Index (የቴክኒክ ብቃትና አስተማማኝነት ሪፖርት)
                </h3>
                <p className="text-xs text-slate-500 mb-6">
                  Industry Standard KPI Formulas: Mechanical Availability %, Operational Utilization %, MTBF & MTTR
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200/80 dark:border-slate-700/60 space-y-2">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                      Mechanical Availability (MA)
                    </span>
                    <span className="text-3xl font-black text-blue-600">{metrics.availabilityRate}%</span>
                    <p className="text-[11px] text-slate-500">
                      Formula: Operating Hours / (Operating Hours + Breakdown Hours) &times; 100
                    </p>
                  </div>

                  <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200/80 dark:border-slate-700/60 space-y-2">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                      Operational Utilization (OU)
                    </span>
                    <span className="text-3xl font-black text-emerald-600">{metrics.utilizationRate}%</span>
                    <p className="text-[11px] text-slate-500">
                      Formula: Working Hours / Total Shift Time &times; 100
                    </p>
                  </div>

                  <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200/80 dark:border-slate-700/60 space-y-2">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                      Mean Time Between Failures (MTBF)
                    </span>
                    <span className="text-3xl font-black text-purple-600">148.5 Hrs</span>
                    <p className="text-[11px] text-slate-500">
                      Average running hours logged between consecutive breakdown events
                    </p>
                  </div>

                  <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200/80 dark:border-slate-700/60 space-y-2">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                      Mean Time To Repair (MTTR)
                    </span>
                    <span className="text-3xl font-black text-rose-600">6.2 Hrs</span>
                    <p className="text-[11px] text-slate-500">
                      Average downtime duration per maintenance intervention
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 7: CANNIBALIZATION REGISTER */}
          {maintenanceSubTab === "CANNIBALIZATION" && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
              <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-800/40">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Layers className="w-4 h-4 text-blue-600" />
                    Cannibalization Status Registration Report (OF/TNT/EAMD/027)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Official tracking of parts transferred from donor machinery to recipient machinery with authorization
                  </p>
                </div>
                <button
                  onClick={() => setActiveModal("REGISTER_CANNIBALIZATION")}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white shadow-xs cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Register Cannibalization Request</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/80 text-[10px] uppercase font-bold text-slate-500 tracking-wider border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="py-3 px-3">Request №</th>
                      <th className="py-3 px-3">Date</th>
                      <th className="py-3 px-3">Donor Machine (From)</th>
                      <th className="py-3 px-3">Donor Plate</th>
                      <th className="py-3 px-3">Recipient Machine (To)</th>
                      <th className="py-3 px-3">Recipient Plate</th>
                      <th className="py-3 px-3">Transferred Spare Parts</th>
                      <th className="py-3 px-3">Operational Reason</th>
                      <th className="py-3 px-3">Approved By</th>
                      <th className="py-3 px-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium text-slate-700 dark:text-slate-300">
                    {initialData.cannibalizations.map((c: any) => (
                      <tr key={c.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors">
                        <td className="py-2.5 px-3 font-mono font-bold text-blue-600">{c.requestNo}</td>
                        <td className="py-2.5 px-3">{new Date(c.requestDate).toLocaleDateString()}</td>
                        <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white">{c.fromEquipmentType}</td>
                        <td className="py-2.5 px-3 font-mono font-bold text-rose-600">{c.fromPlateNo}</td>
                        <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white">{c.toEquipmentType}</td>
                        <td className="py-2.5 px-3 font-mono font-bold text-emerald-600">{c.toPlateNo}</td>
                        <td className="py-2.5 px-3 max-w-64 truncate" title={formatPartsListSummary(c.partsListJson)}>
                          {formatPartsListSummary(c.partsListJson)}
                        </td>
                        <td className="py-2.5 px-3 max-w-48 truncate">{c.reasonOfCannibalization}</td>
                        <td className="py-2.5 px-3 font-semibold">{c.approvedByName || "Division Head"}</td>
                        <td className="py-2.5 px-3 text-center">
                          <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {c.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 8: LUBRICANTS & FUEL UTILIZATION */}
          {maintenanceSubTab === "LUBRICANTS_FUEL" && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-2">
                  <Fuel className="w-4 h-4 text-amber-600" />
                  Lubricants & Fuel Utilization Register (የቅባትና ነዳጅ አጠቃቀም ሪፖርት)
                </h3>
                <p className="text-xs text-slate-500 mb-4">
                  Tracking Engine Oil 15W-40, Hydraulic Oil ISO 68/46, Gear Oil, ATF, and Gas Oil (Diesel) burn rates
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                  <div className="p-3 bg-amber-50/60 dark:bg-amber-950/30 rounded-xl border border-amber-200/60">
                    <span className="text-[10px] uppercase font-bold text-amber-700 block">Total Diesel Supplied</span>
                    <span className="text-xl font-black text-amber-950 dark:text-amber-100">{metrics.totalFuelLiters.toLocaleString()} L</span>
                  </div>
                  <div className="p-3 bg-blue-50/60 dark:bg-blue-950/30 rounded-xl border border-blue-200/60">
                    <span className="text-[10px] uppercase font-bold text-blue-700 block">Average Burn Rate</span>
                    <span className="text-xl font-black text-blue-950 dark:text-blue-100">
                      {metrics.totalWorkingHours > 0
                        ? `${(metrics.totalFuelLiters / metrics.totalWorkingHours).toFixed(2)} L/Hr`
                        : "0.00 L/Hr"}
                    </span>
                  </div>
                  <div className="p-3 bg-emerald-50/60 dark:bg-emerald-950/30 rounded-xl border border-emerald-200/60">
                    <span className="text-[10px] uppercase font-bold text-emerald-700 block">Logged Shift Hours</span>
                    <span className="text-xl font-black text-emerald-950 dark:text-emerald-100">
                      {metrics.totalWorkingHours.toLocaleString(undefined, { maximumFractionDigits: 1 })} Hrs
                    </span>
                  </div>
                  <div className="p-3 bg-purple-50/60 dark:bg-purple-950/30 rounded-xl border border-purple-200/60">
                    <span className="text-[10px] uppercase font-bold text-purple-700 block">Maintenance Parts &amp; Lube</span>
                    <span className="text-xl font-black text-purple-950 dark:text-purple-100">
                      {metrics.totalPartsCost.toLocaleString()} ETB
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 9: REQUISITIONS, SR, PR, PO & BUDGET */}
          {maintenanceSubTab === "REQUISITIONS_BUDGET" && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
                <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-800/40">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <DollarSign className="w-4 h-4 text-emerald-600" />
                      Maintenance Requisitions, SR, PR, PO & Non-Inventory Payments
                    </h3>
                    <p className="text-xs text-slate-500">
                      Summary of spare parts orders, project maintenance budget allocations, and logistics reimbursements
                    </p>
                  </div>
                </div>

                <div className="p-4 space-y-6">
                  {/* Purchase Orders for Spare Parts */}
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-2">
                      Purchase Orders (PO) Summary
                    </h4>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 dark:bg-slate-800 text-[10px] uppercase font-bold text-slate-500 border-b border-slate-200 dark:border-slate-700">
                          <tr>
                            <th className="py-2 px-3">PO Number</th>
                            <th className="py-2 px-3">Order Date</th>
                            <th className="py-2 px-3">Supplier Name</th>
                            <th className="py-2 px-3">Project</th>
                            <th className="py-2 px-3">Subtotal</th>
                            <th className="py-2 px-3">Tax / VAT</th>
                            <th className="py-2 px-3">Total Amount</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium text-slate-700 dark:text-slate-300">
                          {initialData.purchaseOrders.map((po: any) => (
                            <tr key={po.id}>
                              <td className="py-2 px-3 font-mono font-bold text-blue-600">{po.poNumber}</td>
                              <td className="py-2 px-3">{new Date(po.orderDate).toLocaleDateString()}</td>
                              <td className="py-2 px-3 font-semibold">{po.supplier?.name}</td>
                              <td className="py-2 px-3">{po.project?.name || "Central Maintenance"}</td>
                              <td className="py-2 px-3 font-mono">{Number(po.subtotal || 0).toLocaleString()}</td>
                              <td className="py-2 px-3 font-mono">{Number(po.taxAmount || 0).toLocaleString()}</td>
                              <td className="py-2 px-3 font-mono font-bold text-slate-900 dark:text-white">
                                {Number(po.totalAmount || 0).toLocaleString()} ETB
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Non-Inventory Requisitions (Transport, Per Diem, NL) */}
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-2">
                      Non-Inventory Requisitions (Transport, Per Diem, Fuel, NL)
                    </h4>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 dark:bg-slate-800 text-[10px] uppercase font-bold text-slate-500 border-b border-slate-200 dark:border-slate-700">
                          <tr>
                            <th className="py-2 px-3">Request №</th>
                            <th className="py-2 px-3">Date</th>
                            <th className="py-2 px-3">Category</th>
                            <th className="py-2 px-3">Title & Purpose</th>
                            <th className="py-2 px-3">Payee Name</th>
                            <th className="py-2 px-3">Payment Method</th>
                            <th className="py-2 px-3">Net Payable</th>
                            <th className="py-2 px-3 text-center">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium text-slate-700 dark:text-slate-300">
                          {initialData.nonInventoryPayments.map((nip: any) => (
                            <tr key={nip.id}>
                              <td className="py-2 px-3 font-mono font-bold text-blue-600">{nip.requestNo}</td>
                              <td className="py-2 px-3">{new Date(nip.requestDate).toLocaleDateString()}</td>
                              <td className="py-2 px-3 font-semibold text-purple-600">{nip.category}</td>
                              <td className="py-2 px-3 max-w-56 truncate">{nip.title}</td>
                              <td className="py-2 px-3">{nip.payeeName}</td>
                              <td className="py-2 px-3 font-mono text-[11px]">{nip.paymentMethod}</td>
                              <td className="py-2 px-3 font-mono font-bold text-slate-900 dark:text-white">
                                {Number(nip.netPayable || 0).toLocaleString()} ETB
                              </td>
                              <td className="py-2 px-3 text-center">
                                <span className="inline-block px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  {nip.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* 3. DIVISION 2: EQUIPMENT ADMINISTRATION NAVIGATION & VIEWS */}
      {/* ============================================================ */}
      {activeDivision === "ADMINISTRATION" && (
        <div className="space-y-4">
          {/* Administration Sub-Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700">
            {[
              { id: "DAILY_TELEMETRY", label: "Daily Shifts & Telemetry", icon: Gauge },
              { id: "UTILIZATION_PLAN", label: "Utilization Plan", icon: TrendingUp },
              { id: "SERVICE_VEHICLES", label: "Service Vehicles Roster", icon: Car },
              { id: "TRANSFERS_ARRIVALS", label: "Transfers & Arrivals", icon: Truck },
              { id: "ACCIDENTS_INSURANCE", label: "Accidents & Insurance", icon: ShieldCheck },
              { id: "DISPOSAL_PROPOSALS", label: "Disposals (MD-01)", icon: FileText },
              { id: "RENTAL_ADVANCES", label: "Rental Advances & Amortization", icon: DollarSign },
              { id: "TIRE_UTILIZATION", label: "Tire Utilization (042)", icon: Zap },
              { id: "AUXILIARY_EQUIPMENT", label: "Auxiliary Equipment", icon: Cpu },
              { id: "GRAPHIC_ANALYTICS", label: "Graphic Analytics", icon: BarChart3 },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setAdminSubTab(tab.id as any)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    adminSubTab === tab.id
                      ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* TAB 1: DAILY TELEMETRY & SHIFT ACTIVITIES */}
          {adminSubTab === "DAILY_TELEMETRY" && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
              <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-800/40">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Gauge className="w-4 h-4 text-blue-600" />
                    Daily Machines & Trucks Shift Activity Register (የዕለት ማሽነሪዎችና ትራኮች ኦፕሬሽን መመዝገቢያ)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Telemetry: SMU start/end, Engine HR, Fuel coupon/liters, Idle hours, Down hours, Force Majeure, and Type of Work
                  </p>
                </div>
                <button
                  onClick={() => setActiveModal("LOG_SHIFT_TELEMETRY")}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white shadow-xs cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Log Daily Telemetry / Shift Entry</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/80 text-[10px] uppercase font-bold text-slate-500 tracking-wider border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="py-3 px-3">Log Date</th>
                      <th className="py-3 px-3">Equipment</th>
                      <th className="py-3 px-3">Operator</th>
                      <th className="py-3 px-3">Station / Pit</th>
                      <th className="py-3 px-3">SMU Start & End</th>
                      <th className="py-3 px-3">Work Hrs</th>
                      <th className="py-3 px-3">Idle Hrs</th>
                      <th className="py-3 px-3">Down Hrs</th>
                      <th className="py-3 px-3">Force Maj.</th>
                      <th className="py-3 px-3">Work Type</th>
                      <th className="py-3 px-3">Fuel (L)</th>
                      <th className="py-3 px-3">Trips / Km</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium text-slate-700 dark:text-slate-300">
                    {initialData.equipments.flatMap((e) =>
                      (e.shiftLogs || []).map((l: any) => ({ ...l, equipmentCode: e.equipmentCode }))
                    ).map((log: any) => (
                      <tr key={log.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors">
                        <td className="py-2.5 px-3">{new Date(log.logDate).toLocaleDateString()}</td>
                        <td className="py-2.5 px-3 font-mono font-bold text-blue-600">{log.equipmentCode}</td>
                        <td className="py-2.5 px-3">{log.operatorName}</td>
                        <td className="py-2.5 px-3 text-[11px]">{log.workingStation || "Site"}</td>
                        <td className="py-2.5 px-3 font-mono text-[11px]">
                          {Number(log.openingSmu || 0).toLocaleString()} &rarr; {Number(log.closingSmu || 0).toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 font-bold text-emerald-600 font-mono">
                          {Number(log.workingHours || 0).toFixed(1)}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-amber-600">
                          {Number(log.idleHours || 0).toFixed(1)}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-rose-600">
                          {Number(log.breakdownHours || 0).toFixed(1)}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-purple-600">
                          {Number(log.forceMajeureHours || 0).toFixed(1)}
                        </td>
                        <td className="py-2.5 px-3 text-[11px] font-semibold">{log.typeOfWork || log.activityDesc}</td>
                        <td className="py-2.5 px-3 font-mono font-bold text-slate-900 dark:text-white">
                          {Number(log.fuelLiters || 0).toLocaleString()} L
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px]">
                          {log.tripsCount ? `${log.tripsCount} trips` : log.hauledDistanceKm ? `${log.hauledDistanceKm} km` : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: UTILIZATION PLAN */}
          {adminSubTab === "UTILIZATION_PLAN" && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-blue-600" />
                Fleet Utilization Plan vs Actual Progress (የማሽነሪ አጠቃቀም ዕቅድና ክንውን)
              </h3>
              <p className="text-xs text-slate-500">
                Comparing targeted monthly operating hours against actual telemetry per machinery category
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  { category: "Heavy Earthmoving (Excavators & Dozers)", planned: 220, actual: 204, efficiency: 92.7 },
                  { category: "Compaction & Roadwork (Rollers & Graders)", planned: 180, actual: 165, efficiency: 91.6 },
                  { category: "Haulage & Tipper Trucks", planned: 240, actual: 228, efficiency: 95.0 },
                ].map((item, idx) => (
                  <div key={idx} className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
                    <span className="text-xs font-bold text-slate-800 dark:text-white block">{item.category}</span>
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-500">Planned Hours:</span>
                      <span className="font-mono font-bold">{item.planned} Hrs/Mo</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-500">Actual Hours:</span>
                      <span className="font-mono font-bold text-blue-600">{item.actual} Hrs/Mo</span>
                    </div>
                    <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                      <div className="bg-blue-600 h-full rounded-full" style={{ width: `${item.efficiency}%` }} />
                    </div>
                    <span className="text-[11px] font-bold text-emerald-600 block text-right">
                      {item.efficiency}% Target Achieved
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: SERVICE VEHICLES ROSTER */}
          {adminSubTab === "SERVICE_VEHICLES" && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
              <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-800/40">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Car className="w-4 h-4 text-blue-600" />
                    Morning & Evening Service Vehicles Roster (የሰራተኞች ሰርቪስ ተሽከርካሪዎች መመዝገቢያ)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Daily staff transit routes, driver dispatch, passenger headcounts, fuel allocations, and KM tracking
                  </p>
                </div>
                <button
                  onClick={() => setActiveModal("LOG_SERVICE_VEHICLE")}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white shadow-xs cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Log Service Vehicle Trip</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/80 text-[10px] uppercase font-bold text-slate-500 tracking-wider border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="py-3 px-3">Roster №</th>
                      <th className="py-3 px-3">Date</th>
                      <th className="py-3 px-3">Shift Service</th>
                      <th className="py-3 px-3">Transit Route</th>
                      <th className="py-3 px-3">Plate No.</th>
                      <th className="py-3 px-3">Driver Name</th>
                      <th className="py-3 px-3">Departure & Arrival</th>
                      <th className="py-3 px-3">Passengers</th>
                      <th className="py-3 px-3">Fuel (L)</th>
                      <th className="py-3 px-3">Starting & Closing KM</th>
                      <th className="py-3 px-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium text-slate-700 dark:text-slate-300">
                    {initialData.serviceVehicleRosters.map((svr: any) => (
                      <tr key={svr.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors">
                        <td className="py-2.5 px-3 font-mono font-bold text-blue-600">{svr.rosterNo}</td>
                        <td className="py-2.5 px-3">{new Date(svr.date).toLocaleDateString()}</td>
                        <td className="py-2.5 px-3 font-bold text-purple-600">{svr.serviceType}</td>
                        <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-white">{svr.route}</td>
                        <td className="py-2.5 px-3 font-mono font-bold">{svr.plateNumber}</td>
                        <td className="py-2.5 px-3">{svr.driverName}</td>
                        <td className="py-2.5 px-3 font-mono text-[11px]">{svr.departureTime} &rarr; {svr.arrivalTime}</td>
                        <td className="py-2.5 px-3 font-bold text-emerald-600">{svr.passengerCount} Pax</td>
                        <td className="py-2.5 px-3 font-mono">{Number(svr.fuelIssuedLiters || 0).toLocaleString()} L</td>
                        <td className="py-2.5 px-3 font-mono text-[11px]">
                          {Number(svr.startingKm || 0).toLocaleString()} &rarr; {Number(svr.closingKm || 0).toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {svr.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: TRANSFERS & ARRIVALS */}
          {adminSubTab === "TRANSFERS_ARRIVALS" && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
              <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-800/40">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Truck className="w-4 h-4 text-blue-600" />
                    Equipment Transfer & Arrival Register (የማሽነሪ ዝውውርና መድረሻ ሪፖርት)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Inter-project transfers, lowbed carrier logistics, opening SMU verification, and site arrival inspections
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/80 text-[10px] uppercase font-bold text-slate-500 tracking-wider border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="py-3 px-3">Transfer Date</th>
                      <th className="py-3 px-3">Equipment</th>
                      <th className="py-3 px-3">Plate / Serial</th>
                      <th className="py-3 px-3">Destination Project</th>
                      <th className="py-3 px-3">Meter Reading</th>
                      <th className="py-3 px-3">Assigned Operator</th>
                      <th className="py-3 px-3">Rental Rate</th>
                      <th className="py-3 px-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium text-slate-700 dark:text-slate-300">
                    {initialData.equipments.flatMap((e) =>
                      (e.deployments || []).map((d: any) => ({ ...d, equipmentCode: e.equipmentCode, equipmentName: e.name, plateNumber: e.plateNumber }))
                    ).map((dep: any) => (
                      <tr key={dep.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors">
                        <td className="py-2.5 px-3">{new Date(dep.deployDate).toLocaleDateString()}</td>
                        <td className="py-2.5 px-3">
                          <span className="font-mono font-bold text-blue-600 block">{dep.equipmentCode}</span>
                          <span className="text-[10px] text-slate-400 block">{dep.equipmentName}</span>
                        </td>
                        <td className="py-2.5 px-3 font-mono font-semibold">{dep.plateNumber || "—"}</td>
                        <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white">
                          {dep.project?.name || "Project Site"}
                        </td>
                        <td className="py-2.5 px-3 font-mono">{Number(dep.meterReading || 0).toLocaleString()} Hrs</td>
                        <td className="py-2.5 px-3">{dep.operatorName || "Designated Driver"}</td>
                        <td className="py-2.5 px-3 font-mono">{Number(dep.rentalRate || 0).toLocaleString()} ETB</td>
                        <td className="py-2.5 px-3 text-center">
                          <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                            {dep.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 5: ACCIDENTS & INSURANCE */}
          {adminSubTab === "ACCIDENTS_INSURANCE" && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
              <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-800/40">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-rose-600" />
                    Equipment Accident Register, Report & Insurance Follow-up (OF/TNT/EAMD/ACC-01)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Police reports, surveyor inspections, estimated damage, repair recovery, and insurer claims
                  </p>
                </div>
                <button
                  onClick={() => setActiveModal("LOG_ACCIDENT")}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-xs font-semibold text-white shadow-xs cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Report Equipment Accident</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/80 text-[10px] uppercase font-bold text-slate-500 tracking-wider border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="py-3 px-3">Accident №</th>
                      <th className="py-3 px-3">Date & Time</th>
                      <th className="py-3 px-3">Equipment / Vehicle</th>
                      <th className="py-3 px-3">Plate / Tag</th>
                      <th className="py-3 px-3">Driver / Operator</th>
                      <th className="py-3 px-3">Incident Location</th>
                      <th className="py-3 px-3">Damage Severity</th>
                      <th className="py-3 px-3">Police Station / Ref</th>
                      <th className="py-3 px-3">Insurance Claim №</th>
                      <th className="py-3 px-3">Estimated Damage</th>
                      <th className="py-3 px-3">Claim Status</th>
                      <th className="py-3 px-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium text-slate-700 dark:text-slate-300">
                    {initialData.accidents.map((acc: any) => (
                      <tr key={acc.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors">
                        <td className="py-2.5 px-3 font-mono font-bold text-rose-600">{acc.accidentNo}</td>
                        <td className="py-2.5 px-3">
                          {new Date(acc.accidentDate).toLocaleDateString()} {acc.accidentTime || ""}
                        </td>
                        <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white">{acc.equipmentType}</td>
                        <td className="py-2.5 px-3 font-mono font-bold">{acc.plateOrCode}</td>
                        <td className="py-2.5 px-3">{acc.driverOperatorName}</td>
                        <td className="py-2.5 px-3">{acc.location}</td>
                        <td className="py-2.5 px-3">
                          <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${
                            acc.damageSeverity === "TOTAL_LOSS" || acc.damageSeverity === "SEVERE"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-amber-100 text-amber-800"
                          }`}>
                            {acc.damageSeverity}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px]">
                          {acc.policeReportNo ? `${acc.policeStation || ""}: ${acc.policeReportNo}` : "—"}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-blue-600 font-semibold">{acc.insuranceClaimNo || "Pending"}</td>
                        <td className="py-2.5 px-3 font-mono font-bold text-slate-900 dark:text-white">
                          {Number(acc.estimatedRepairCost || 0).toLocaleString()} ETB
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                            {acc.insuranceStatus}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <button
                            onClick={() => {
                              setSelectedRecordForEdit(acc);
                              setActiveModal("UPDATE_ACCIDENT_MODAL");
                            }}
                            className="text-xs text-blue-600 hover:text-blue-800 font-semibold cursor-pointer"
                          >
                            Update Claim
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 6: DISPOSAL PROPOSALS (MODEL MD-01) */}
          {adminSubTab === "DISPOSAL_PROPOSALS" && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
              <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-800/40">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <FileText className="w-4 h-4 text-blue-600" />
                    Equipment Disposal Proposal Form & Voucher (MODEL MD-01 / OF/TNT/MAT/035)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Quadripartite Disposal Board recommendations, auction valuations, and asset deregistrations
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/80 text-[10px] uppercase font-bold text-slate-500 tracking-wider border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="py-3 px-3">Disposal №</th>
                      <th className="py-3 px-3">Date</th>
                      <th className="py-3 px-3">Asset Item Name</th>
                      <th className="py-3 px-3">Plate / Serial</th>
                      <th className="py-3 px-3">Acquisition Cost</th>
                      <th className="py-3 px-3">Net Book Value</th>
                      <th className="py-3 px-3">Condition Reason</th>
                      <th className="py-3 px-3">Disposal Method</th>
                      <th className="py-3 px-3">Reserve Price</th>
                      <th className="py-3 px-3 text-center">Board Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium text-slate-700 dark:text-slate-300">
                    {initialData.disposalRecords.map((disp: any) => (
                      <tr key={disp.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors">
                        <td className="py-2.5 px-3 font-mono font-bold text-blue-600">{disp.disposalNo}</td>
                        <td className="py-2.5 px-3">{new Date(disp.disposalDate).toLocaleDateString()}</td>
                        <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white">{disp.itemName}</td>
                        <td className="py-2.5 px-3 font-mono">{disp.serialOrPlateNo || "—"}</td>
                        <td className="py-2.5 px-3 font-mono">{Number(disp.acquisitionCost || 0).toLocaleString()}</td>
                        <td className="py-2.5 px-3 font-mono font-bold">{Number(disp.bookValue || 0).toLocaleString()} ETB</td>
                        <td className="py-2.5 px-3">{disp.conditionReason}</td>
                        <td className="py-2.5 px-3 font-semibold">{disp.disposalMethod}</td>
                        <td className="py-2.5 px-3 font-mono text-emerald-600">
                          {disp.reservePrice ? `${Number(disp.reservePrice).toLocaleString()} ETB` : "—"}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                            {disp.boardApprovalStatus}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 7: RENTAL ADVANCES & AMORTIZATION */}
          {adminSubTab === "RENTAL_ADVANCES" && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
              <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-800/40">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-emerald-600" />
                    Equipment Advance Payment Sheet & Deduction Follow-up (የኪራይ ቅድሚያ ክፍያና ተቀናሽ ሰነድ)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Progressive advance amortization, dry-lease fuel deductions, and maintenance chargebacks
                  </p>
                </div>
                <Link
                  href="/equipment/machinery-ops"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-xs font-semibold text-white shadow-xs"
                >
                  <Clock className="w-3.5 h-3.5" />
                  Open Machinery Op-Mgt &amp; Lessor Advances
                </Link>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/80 text-[10px] uppercase font-bold text-slate-500 tracking-wider border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="py-3 px-3">Agreement №</th>
                      <th className="py-3 px-3">Lessor / Supplier</th>
                      <th className="py-3 px-3">Equipment</th>
                      <th className="py-3 px-3">Hourly Rate</th>
                      <th className="py-3 px-3">Advance Paid</th>
                      <th className="py-3 px-3">Recovery Rate</th>
                      <th className="py-3 px-3">Total Recovered</th>
                      <th className="py-3 px-3">Advance Balance</th>
                      <th className="py-3 px-3">Fuel Deductions</th>
                      <th className="py-3 px-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium text-slate-700 dark:text-slate-300">
                    {initialData.rentalAgreements.map((ra: any) => {
                      const advancePaid = Number(ra.advancePaymentAmount || 0);
                      const recovered = Number(ra.advanceRecoveredAmount || 0);
                      const balance = Math.max(0, advancePaid - recovered);
                      return (
                        <tr key={ra.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors">
                          <td className="py-2.5 px-3 font-mono font-bold text-blue-600">{ra.agreementNo}</td>
                          <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white">{ra.vendorOrCustomerName}</td>
                          <td className="py-2.5 px-3">{ra.equipmentName}</td>
                          <td className="py-2.5 px-3 font-mono">{Number(ra.agreedHourlyRate || 0).toLocaleString()} ETB</td>
                          <td className="py-2.5 px-3 font-mono font-bold">{advancePaid.toLocaleString()} ETB</td>
                          <td className="py-2.5 px-3 font-mono">{Number(ra.advanceRecoveryRatePercent || 20)}%</td>
                          <td className="py-2.5 px-3 font-mono text-emerald-600 font-bold">{recovered.toLocaleString()} ETB</td>
                          <td className="py-2.5 px-3 font-mono text-amber-600 font-bold">{balance.toLocaleString()} ETB</td>
                          <td className="py-2.5 px-3 font-mono text-rose-600 font-bold">
                            {ra.paymentCertificates?.reduce((acc: number, c: any) => acc + Number(c.fuelDeductions || 0), 0).toLocaleString() || 0} ETB
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                              {ra.status}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 8: TIRE UTILIZATION (OF/TNT/EAMD/042) */}
          {adminSubTab === "TIRE_UTILIZATION" && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
              <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-800/40">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Zap className="w-4 h-4 text-blue-600" />
                    Tire Utilization & Carcass Lifecycle Follow-up (OF/TNT/EAMD/042)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Wheel position, tire brand & size, installed KM/hours, wear analysis, and retreading disposition
                  </p>
                </div>
                <button
                  onClick={() => setActiveModal("LOG_TIRE")}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white shadow-xs cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Log Tire Movement</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/80 text-[10px] uppercase font-bold text-slate-500 tracking-wider border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="py-3 px-3">Record №</th>
                      <th className="py-3 px-3">Equipment / Truck</th>
                      <th className="py-3 px-3">Tire Brand & Size</th>
                      <th className="py-3 px-3">Serial №</th>
                      <th className="py-3 px-3">Wheel Pos.</th>
                      <th className="py-3 px-3">Installed Reading</th>
                      <th className="py-3 px-3">Removed Reading</th>
                      <th className="py-3 px-3">Service Life</th>
                      <th className="py-3 px-3">Disposition</th>
                      <th className="py-3 px-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium text-slate-700 dark:text-slate-300">
                    {initialData.tireLogs.map((tl: any) => (
                      <tr key={tl.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors">
                        <td className="py-2.5 px-3 font-mono font-bold text-blue-600">{tl.recordNo}</td>
                        <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white">
                          {tl.plateOrCode} <span className="text-[10px] text-slate-400 block font-normal">{tl.equipmentType}</span>
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="font-semibold block">{tl.tireBrand}</span>
                          <span className="text-[10px] font-mono text-slate-500">{tl.tireSize}</span>
                        </td>
                        <td className="py-2.5 px-3 font-mono">{tl.serialNumber || "—"}</td>
                        <td className="py-2.5 px-3 font-bold text-purple-600">{tl.wheelPosition}</td>
                        <td className="py-2.5 px-3 font-mono">{Number(tl.installedHoursKm || 0).toLocaleString()}</td>
                        <td className="py-2.5 px-3 font-mono">
                          {tl.removedHoursKm ? Number(tl.removedHoursKm).toLocaleString() : "Active"}
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold text-emerald-600">
                          {tl.totalServiceHoursKm ? `${Number(tl.totalServiceHoursKm).toLocaleString()} km/hr` : "In Service"}
                        </td>
                        <td className="py-2.5 px-3 font-semibold">{tl.disposition}</td>
                        <td className="py-2.5 px-3 text-center">
                          <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {tl.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 9: AUXILIARY EQUIPMENT RENTALS */}
          {adminSubTab === "AUXILIARY_EQUIPMENT" && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
              <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-800/40">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Cpu className="w-4 h-4 text-blue-600" />
                    Rental Auxiliary Equipment Follow-up (የተከራዩ አጋዥ መሣሪያዎች ክትትል ሪፖርት)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Air compressors, diesel generators, dewatering pumps, light towers, and welding generator sets
                  </p>
                </div>
                <button
                  onClick={() => setActiveModal("ADD_AUXILIARY")}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white shadow-xs cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Register Auxiliary Equipment</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/80 text-[10px] uppercase font-bold text-slate-500 tracking-wider border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="py-3 px-3">Tracking №</th>
                      <th className="py-3 px-3">Equipment Name</th>
                      <th className="py-3 px-3">Type</th>
                      <th className="py-3 px-3">Serial / Tag</th>
                      <th className="py-3 px-3">Supplier Name</th>
                      <th className="py-3 px-3">Assigned Project</th>
                      <th className="py-3 px-3">Daily Rate</th>
                      <th className="py-3 px-3">Monthly Rate</th>
                      <th className="py-3 px-3">Fuel Mode</th>
                      <th className="py-3 px-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium text-slate-700 dark:text-slate-300">
                    {initialData.auxiliaryRentals.map((aux: any) => (
                      <tr key={aux.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors">
                        <td className="py-2.5 px-3 font-mono font-bold text-blue-600">{aux.trackingNo}</td>
                        <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white">{aux.equipmentName}</td>
                        <td className="py-2.5 px-3 font-semibold text-purple-600">{aux.equipmentType}</td>
                        <td className="py-2.5 px-3 font-mono">{aux.serialOrPlateNo}</td>
                        <td className="py-2.5 px-3">{aux.supplierName}</td>
                        <td className="py-2.5 px-3 font-semibold">{aux.project?.name || "Central Depot"}</td>
                        <td className="py-2.5 px-3 font-mono">{Number(aux.dailyRate || 0).toLocaleString()} ETB</td>
                        <td className="py-2.5 px-3 font-mono font-bold">{Number(aux.monthlyRate || 0).toLocaleString()} ETB</td>
                        <td className="py-2.5 px-3">
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                            {aux.fuelMode}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {aux.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 10: GRAPHIC ANALYTICS & PRODUCTIVITY */}
          {adminSubTab === "GRAPHIC_ANALYTICS" && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-6">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-blue-600" />
                Fleet Productivity & Graphic Telemetry (የማሽነሪዎች ውጤታማነትና ግራፊክስ ሪፖርት)
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Visual Hours Distribution Bar */}
                <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Fleet Hours Distribution
                  </h4>
                  <div className="space-y-3">
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-600 dark:text-slate-400">Effective Working Hours:</span>
                        <span className="font-bold text-emerald-600">{metrics.totalWorkingHours.toLocaleString()} Hrs</span>
                      </div>
                      <div className="w-full bg-slate-200 dark:bg-slate-700 h-2.5 rounded-full overflow-hidden">
                        <div className="bg-emerald-500 h-full rounded-full" style={{ width: "81%" }} />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-600 dark:text-slate-400">Standby / Idle Hours:</span>
                        <span className="font-bold text-amber-600">{metrics.totalIdleHours.toLocaleString()} Hrs</span>
                      </div>
                      <div className="w-full bg-slate-200 dark:bg-slate-700 h-2.5 rounded-full overflow-hidden">
                        <div className="bg-amber-500 h-full rounded-full" style={{ width: "12%" }} />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-600 dark:text-slate-400">Breakdown Downtime:</span>
                        <span className="font-bold text-rose-600">{metrics.totalBreakdownHours.toLocaleString()} Hrs</span>
                      </div>
                      <div className="w-full bg-slate-200 dark:bg-slate-700 h-2.5 rounded-full overflow-hidden">
                        <div className="bg-rose-500 h-full rounded-full" style={{ width: "7%" }} />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Maintenance Cost Breakdown */}
                <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Maintenance Cost Allocation
                  </h4>
                  <div className="space-y-3">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-600 dark:text-slate-400">Spare Parts & Components:</span>
                      <span className="font-mono font-bold">{metrics.totalPartsCost.toLocaleString()} ETB</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-600 dark:text-slate-400">In-house Mechanic Labor:</span>
                      <span className="font-mono font-bold text-blue-600">{metrics.totalLaborCost.toLocaleString()} ETB</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-600 dark:text-slate-400">Outsourced Garage Repairs:</span>
                      <span className="font-mono font-bold text-purple-600">{metrics.totalOutsourceCost.toLocaleString()} ETB</span>
                    </div>
                    <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex justify-between text-xs font-bold">
                      <span>Total Maintenance Expenditure:</span>
                      <span className="font-mono text-emerald-600">{metrics.totalMaintenanceCost.toLocaleString()} ETB</span>
                    </div>
                  </div>
                </div>

                {/* Safety & Incident Status */}
                <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Safety & Fleet Integrity
                  </h4>
                  <div className="space-y-3 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-600 dark:text-slate-400">Total Recorded Incidents:</span>
                      <span className="font-bold">{metrics.totalAccidents}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600 dark:text-slate-400">Open Insurance Claims:</span>
                      <span className="font-bold text-amber-600">{metrics.openAccidents}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600 dark:text-slate-400">Fleet Availability Index:</span>
                      <span className="font-bold text-emerald-600">{metrics.availabilityRate}%</span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-[11px] text-emerald-800 dark:text-emerald-300 font-medium">
                      &bull; Zero fatal industrial incidents reported in current reporting cycle.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* 4. MODALS FOR RECORDING OPERATIONS */}
      {/* ============================================================ */}

      {/* Modal: Log Daily Shift Telemetry */}
      {activeModal === "LOG_SHIFT_TELEMETRY" && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Gauge className="w-5 h-5 text-blue-600" />
                Log Daily Equipment / Truck Shift Telemetry
              </h3>
              <button onClick={() => setActiveModal(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            {modalError && (
              <div className="mt-3 p-3 bg-rose-50 text-rose-700 text-xs rounded-lg flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{modalError}</span>
              </div>
            )}
            <form onSubmit={(e) => handleFormAction(logEquipmentShiftTelemetry, e)} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Equipment *</label>
                  <select name="equipmentId" required className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800">
                    {initialData.equipments.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.equipmentCode} — {e.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Project Site</label>
                  <select name="projectId" className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800">
                    <option value="">Central Yard / Depot</option>
                    {initialData.projects.map((p) => (
                      <option key={p.id} value={p.id}>{p.code} - {p.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Log Date</label>
                  <input type="date" name="logDate" defaultValue={new Date().toISOString().split("T")[0]} className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Shift Type</label>
                  <select name="shiftType" defaultValue="DAY" className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800">
                    <option value="DAY">Day Shift</option>
                    <option value="NIGHT">Night Shift</option>
                    <option value="OVERTIME">Overtime</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Operator Name</label>
                  <input type="text" name="operatorName" placeholder="Operator Name" className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800" />
                </div>
              </div>

              <div className="grid grid-cols-4 gap-3 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">SMU Starting</label>
                  <input type="number" step="0.1" name="openingSmu" required placeholder="0.0" className="w-full px-2 py-1.5 text-xs font-mono border rounded bg-white dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">SMU Ending</label>
                  <input type="number" step="0.1" name="closingSmu" required placeholder="0.0" className="w-full px-2 py-1.5 text-xs font-mono border rounded bg-white dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Engine HR Start</label>
                  <input type="number" step="0.1" name="engineHrStart" placeholder="0.0" className="w-full px-2 py-1.5 text-xs font-mono border rounded bg-white dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Engine HR End</label>
                  <input type="number" step="0.1" name="engineHrEnd" placeholder="0.0" className="w-full px-2 py-1.5 text-xs font-mono border rounded bg-white dark:bg-slate-800" />
                </div>
              </div>

              <div className="grid grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Working Hours</label>
                  <input type="number" step="0.1" name="workingHours" placeholder="8.0" className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Idle Hours</label>
                  <input type="number" step="0.1" name="idleHours" defaultValue="0" className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Down Hours</label>
                  <input type="number" step="0.1" name="breakdownHours" defaultValue="0" className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Force Majeure</label>
                  <input type="number" step="0.1" name="forceMajeureHours" defaultValue="0" className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800" />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Type of Work</label>
                  <input type="text" name="typeOfWork" placeholder="Cut & fill, trenching, haulage" className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Fuel Received (Liters)</label>
                  <input type="number" step="0.1" name="fuelLiters" placeholder="0.0" className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Fuel Coupon №</label>
                  <input type="text" name="fuelCouponNo" placeholder="CP-12849" className="w-full px-3 py-2 text-xs font-mono border rounded-lg bg-white dark:bg-slate-800" />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end space-x-2">
                <button type="button" onClick={() => setActiveModal(null)} className="px-3 py-1.5 text-xs text-slate-600">
                  Cancel
                </button>
                <button type="submit" disabled={isPending} className="px-4 py-1.5 text-xs font-semibold rounded-lg text-white bg-blue-600 hover:bg-blue-700">
                  {isPending ? "Recording..." : "Save Shift Telemetry"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Generate Work Order */}
      {activeModal === "GENERATE_WORK_ORDER" && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Wrench className="w-5 h-5 text-blue-600" />
                Generate Sequential Maintenance Work Order
              </h3>
              <button onClick={() => setActiveModal(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={(e) => handleFormAction(createMaintenanceWorkOrder, e)} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Equipment *</label>
                <select name="equipmentId" required className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800">
                  {initialData.equipments.map((e) => (
                    <option key={e.id} value={e.id}>{e.equipmentCode} — {e.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Complaint / Defect Description *</label>
                <textarea name="complaint" required rows={2} placeholder="Describe malfunction or scheduled service scope..." className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Service Type</label>
                  <select name="serviceType" defaultValue="REGULAR" className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800">
                    <option value="REGULAR">Regular Service (A/B/C/D)</option>
                    <option value="BREAKDOWN">Emergency Breakdown</option>
                    <option value="OVERHAUL">Component Overhaul</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Assigned Mechanic</label>
                  <input type="text" name="mechanicName" placeholder="Lead Mechanic Name" className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Est. Labor Cost</label>
                  <input type="number" step="0.01" name="laborCost" defaultValue="0" className="w-full px-2 py-1.5 text-xs font-mono border rounded bg-white dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Est. Parts Cost</label>
                  <input type="number" step="0.01" name="partsCost" defaultValue="0" className="w-full px-2 py-1.5 text-xs font-mono border rounded bg-white dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Outsource Cost</label>
                  <input type="number" step="0.01" name="outsourcedCost" defaultValue="0" className="w-full px-2 py-1.5 text-xs font-mono border rounded bg-white dark:bg-slate-800" />
                </div>
              </div>
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end space-x-2">
                <button type="button" onClick={() => setActiveModal(null)} className="px-3 py-1.5 text-xs text-slate-600">Cancel</button>
                <button type="submit" disabled={isPending} className="px-4 py-1.5 text-xs font-semibold rounded-lg text-white bg-blue-600 hover:bg-blue-700">
                  {isPending ? "Generating..." : "Generate Work Order"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Report Accident */}
      {activeModal === "LOG_ACCIDENT" && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-rose-600" />
                Register Equipment / Vehicle Accident (OF/TNT/EAMD/ACC-01)
              </h3>
              <button onClick={() => setActiveModal(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={(e) => handleFormAction(logEquipmentAccident, e)} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Plate / Code *</label>
                  <input type="text" name="plateOrCode" required placeholder="e.g. 3-84192 ET" className="w-full px-3 py-2 text-xs font-mono font-bold border rounded-lg bg-white dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Equipment Type *</label>
                  <input type="text" name="equipmentType" required placeholder="e.g. Tipper Truck" className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Driver / Operator Name *</label>
                  <input type="text" name="driverOperatorName" required placeholder="Driver Name" className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Incident Location *</label>
                  <input type="text" name="location" required placeholder="Site / Road Location" className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Description of Accident *</label>
                <textarea name="description" required rows={2} placeholder="Explain how the collision or turnover occurred..." className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Damage Severity</label>
                  <select name="damageSeverity" defaultValue="MINOR" className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 font-semibold">
                    <option value="MINOR">Minor Dents / Scratch</option>
                    <option value="MODERATE">Moderate Mechanical Damage</option>
                    <option value="SEVERE">Severe Structural Damage</option>
                    <option value="TOTAL_LOSS">Total Loss / Write-off</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Estimated Repair Cost (ETB)</label>
                  <input type="number" step="0.01" name="estimatedRepairCost" defaultValue="0" className="w-full px-3 py-2 text-xs font-mono font-bold border rounded-lg bg-white dark:bg-slate-800" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Police Report №</label>
                  <input type="text" name="policeReportNo" placeholder="POL-84912" className="w-full px-3 py-2 text-xs font-mono border rounded-lg bg-white dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Insurance Claim №</label>
                  <input type="text" name="insuranceClaimNo" placeholder="EIC-CLM-2026-09" className="w-full px-3 py-2 text-xs font-mono border rounded-lg bg-white dark:bg-slate-800" />
                </div>
              </div>
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end space-x-2">
                <button type="button" onClick={() => setActiveModal(null)} className="px-3 py-1.5 text-xs text-slate-600">Cancel</button>
                <button type="submit" disabled={isPending} className="px-4 py-1.5 text-xs font-semibold rounded-lg text-white bg-rose-600 hover:bg-rose-700">
                  {isPending ? "Submitting..." : "Submit Accident Report"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Log Service Vehicle Trip */}
      {activeModal === "LOG_SERVICE_VEHICLE" && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Car className="w-5 h-5 text-blue-600" />
                Log Service Vehicle Trip (Morning / Evening)
              </h3>
              <button onClick={() => setActiveModal(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={(e) => handleFormAction(logServiceVehicleTrip, e)} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Plate Number *</label>
                  <input type="text" name="plateNumber" required placeholder="3-ET-19482" className="w-full px-3 py-2 text-xs font-mono font-bold border rounded-lg bg-white dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Service Type</label>
                  <select name="serviceType" defaultValue="MORNING" className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 font-semibold">
                    <option value="MORNING">Morning Service Route</option>
                    <option value="EVENING">Evening Service Route</option>
                    <option value="SPECIAL_SHIFT">Special Emergency Shift</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Transit Route *</label>
                <input type="text" name="route" required placeholder="e.g. Megenagna - Bole - Skills Park Project" className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Driver Name *</label>
                  <input type="text" name="driverName" required placeholder="Driver Name" className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Passengers Count</label>
                  <input type="number" name="passengerCount" defaultValue="14" className="w-full px-3 py-2 text-xs font-mono border rounded-lg bg-white dark:bg-slate-800" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Departure Time</label>
                  <input type="text" name="departureTime" defaultValue="06:30 AM" className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Arrival Time</label>
                  <input type="text" name="arrivalTime" defaultValue="07:45 AM" className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800" />
                </div>
              </div>
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end space-x-2">
                <button type="button" onClick={() => setActiveModal(null)} className="px-3 py-1.5 text-xs text-slate-600">Cancel</button>
                <button type="submit" disabled={isPending} className="px-4 py-1.5 text-xs font-semibold rounded-lg text-white bg-blue-600 hover:bg-blue-700">
                  {isPending ? "Logging..." : "Log Service Trip"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Log Tire Movement */}
      {activeModal === "LOG_TIRE" && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Zap className="w-5 h-5 text-blue-600" />
                Log Tire Installation & Movement (OF/TNT/EAMD/042)
              </h3>
              <button onClick={() => setActiveModal(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={(e) => handleFormAction(logEquipmentTire, e)} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Equipment / Truck Plate *</label>
                  <input type="text" name="plateOrCode" required placeholder="3-ET-84912" className="w-full px-3 py-2 text-xs font-mono font-bold border rounded-lg bg-white dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Equipment Type</label>
                  <input type="text" name="equipmentType" defaultValue="Dump Truck" className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Tire Brand *</label>
                  <input type="text" name="tireBrand" required placeholder="Michelin / Double Coin" className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Tire Size *</label>
                  <input type="text" name="tireSize" required placeholder="315/80R22.5" className="w-full px-3 py-2 text-xs font-mono border rounded-lg bg-white dark:bg-slate-800" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Wheel Position</label>
                  <select name="wheelPosition" defaultValue="FL" className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 font-mono font-bold">
                    <option value="FL">FL (Front Left)</option>
                    <option value="FR">FR (Front Right)</option>
                    <option value="RL1">RL1 (Rear Left Inner)</option>
                    <option value="RL2">RL2 (Rear Left Outer)</option>
                    <option value="RR1">RR1 (Rear Right Inner)</option>
                    <option value="RR2">RR2 (Rear Right Outer)</option>
                    <option value="SPARE">Spare Tire</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Installation KM / Hours</label>
                  <input type="number" step="0.1" name="installedHoursKm" defaultValue="0" className="w-full px-3 py-2 text-xs font-mono border rounded-lg bg-white dark:bg-slate-800" />
                </div>
              </div>
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end space-x-2">
                <button type="button" onClick={() => setActiveModal(null)} className="px-3 py-1.5 text-xs text-slate-600">Cancel</button>
                <button type="submit" disabled={isPending} className="px-4 py-1.5 text-xs font-semibold rounded-lg text-white bg-blue-600 hover:bg-blue-700">
                  {isPending ? "Saving..." : "Save Tire Record"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Register Cannibalization */}
      {activeModal === "REGISTER_CANNIBALIZATION" && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Layers className="w-5 h-5 text-blue-600" />
                Cannibalization Request Form (OF/TNT/EAMD/027)
              </h3>
              <button onClick={() => setActiveModal(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={(e) => handleFormAction(createCannibalizationEntry, e)} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3 p-3 bg-rose-50/50 dark:bg-rose-950/20 rounded-xl border border-rose-200/50">
                <div>
                  <label className="block text-[10px] font-bold text-rose-700 uppercase mb-0.5">Donor Machine Type *</label>
                  <input type="text" name="fromEquipmentType" required placeholder="e.g. Excavator" className="w-full px-2 py-1.5 text-xs border rounded bg-white dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-rose-700 uppercase mb-0.5">Donor Plate No. *</label>
                  <input type="text" name="fromPlateNo" required placeholder="e.g. 3-84192 ET" className="w-full px-2 py-1.5 text-xs font-mono font-bold border rounded bg-white dark:bg-slate-800" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 p-3 bg-emerald-50/50 dark:bg-emerald-950/20 rounded-xl border border-emerald-200/50">
                <div>
                  <label className="block text-[10px] font-bold text-emerald-700 uppercase mb-0.5">Recipient Machine *</label>
                  <input type="text" name="toEquipmentType" required placeholder="e.g. Excavator" className="w-full px-2 py-1.5 text-xs border rounded bg-white dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-emerald-700 uppercase mb-0.5">Recipient Plate *</label>
                  <input type="text" name="toPlateNo" required placeholder="e.g. 3-19284 ET" className="w-full px-2 py-1.5 text-xs font-mono font-bold border rounded bg-white dark:bg-slate-800" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Spare Parts to Remove / Cannibalize *</label>
                <input type="text" name="partsListJson" required placeholder="e.g. Hydraulic Main Control Valve, Turbocharger" className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 font-semibold" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Reason & Justification *</label>
                <textarea name="reasonOfCannibalization" required rows={2} placeholder="Justify why parts must be transferred before procurement..." className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800" />
              </div>
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end space-x-2">
                <button type="button" onClick={() => setActiveModal(null)} className="px-3 py-1.5 text-xs text-slate-600">Cancel</button>
                <button type="submit" disabled={isPending} className="px-4 py-1.5 text-xs font-semibold rounded-lg text-white bg-blue-600 hover:bg-blue-700">
                  {isPending ? "Submitting..." : "Submit Cannibalization Request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Log Breakdown */}
      {activeModal === "LOG_BREAKDOWN" && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-rose-600" />
                Record Breakdown & Downtime (OF/TNT/EAMD/030)
              </h3>
              <button onClick={() => setActiveModal(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={(e) => handleFormAction(logEquipmentBreakdown, e)} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Equipment *</label>
                  <select name="equipmentId" required className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800">
                    {initialData.equipments.map((e) => (
                      <option key={e.id} value={e.id}>{e.equipmentCode} — {e.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Plate / Code</label>
                  <input type="text" name="plateNo" placeholder="3-84192 ET" className="w-full px-3 py-2 text-xs font-mono font-bold border rounded-lg bg-white dark:bg-slate-800" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Reason of Down *</label>
                <input type="text" name="reasonOfDown" required placeholder="e.g. Engine oil leakage, Track chain snapped" className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Action Taken *</label>
                <textarea name="actionTaken" required rows={2} placeholder="Immediate workshop repair actions initiated..." className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Workshop Location</label>
                  <input type="text" name="location" defaultValue="CENTRAL" className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Repair Status</label>
                  <select name="repairStatus" defaultValue="UNDER_MAINTENANCE" className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 font-semibold">
                    <option value="DOWN">Down (Awaiting Inspection)</option>
                    <option value="PROFORMA">Proforma Sourcing</option>
                    <option value="UNDER_MAINTENANCE">Under Workshop Maintenance</option>
                    <option value="REPAIRED">Repaired & Back to Fleet</option>
                  </select>
                </div>
              </div>
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end space-x-2">
                <button type="button" onClick={() => setActiveModal(null)} className="px-3 py-1.5 text-xs text-slate-600">Cancel</button>
                <button type="submit" disabled={isPending} className="px-4 py-1.5 text-xs font-semibold rounded-lg text-white bg-rose-600 hover:bg-rose-700">
                  {isPending ? "Saving..." : "Log Breakdown"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Quick Register Equipment (Full Technical Data) */}
      {activeModal === "ADD_EQUIPMENT_QUICK" && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Truck className="w-5 h-5 text-blue-600" />
                Register Equipment Asset (Full Technical Specification)
              </h3>
              <button onClick={() => setActiveModal(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            {modalError && (
              <div className="mt-3 p-3 bg-rose-50 text-rose-700 text-xs rounded-lg flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{modalError}</span>
              </div>
            )}
            <form onSubmit={(e) => handleFormAction(registerEquipment, e)} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Equipment Code *</label>
                  <input type="text" name="equipmentCode" required placeholder="e.g. EQ-EXC-005" className="w-full px-3 py-2 text-xs font-mono font-bold border rounded-lg bg-white dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Category *</label>
                  <select name="category" required defaultValue="Heavy Earthmoving" className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 font-semibold">
                    <option value="Heavy Earthmoving">Heavy Earthmoving (Excavator, Dozer)</option>
                    <option value="Compaction & Roadwork">Compaction & Roadwork (Roller, Grader)</option>
                    <option value="Lifting & Cranes">Lifting & Cranes (Crane, Hoist)</option>
                    <option value="Haulage & Transport">Haulage & Transport (Tipper, Lowbed)</option>
                    <option value="Concrete & Batching">Concrete & Batching (Mixer, Pump)</option>
                    <option value="Light & Auxiliary">Light & Auxiliary (Generator, Compressor)</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Machine Name & Model Title *</label>
                <input type="text" name="name" required placeholder="e.g. Caterpillar 336D Hydraulic Excavator" className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 font-medium" />
              </div>
              <div className="grid grid-cols-3 gap-2.5 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Brand / Make</label>
                  <input type="text" name="brand" placeholder="Caterpillar" className="w-full px-2 py-1.5 text-xs border rounded bg-white dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Model</label>
                  <input type="text" name="model" placeholder="336D2L" className="w-full px-2 py-1.5 text-xs border rounded bg-white dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Serial No. (S/No)</label>
                  <input type="text" name="serialNumber" placeholder="CAT0336D..." className="w-full px-2 py-1.5 text-xs font-mono border rounded bg-white dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Engine Number</label>
                  <input type="text" name="engineNumber" placeholder="ENG-9102" className="w-full px-2 py-1.5 text-xs font-mono border rounded bg-white dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Chassis Number</label>
                  <input type="text" name="chassisNumber" placeholder="CHS-8491" className="w-full px-2 py-1.5 text-xs font-mono border rounded bg-white dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Manufacturing Year</label>
                  <input type="number" name="manufacturingYear" placeholder="2022" className="w-full px-2 py-1.5 text-xs border rounded bg-white dark:bg-slate-800" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Plate Number</label>
                  <input type="text" name="plateNumber" placeholder="3-84192 ET" className="w-full px-3 py-2 text-xs font-mono font-bold border rounded-lg bg-white dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Ownership</label>
                  <select name="ownership" defaultValue="OWNED" className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 font-semibold">
                    <option value="OWNED">TNT Owned Asset</option>
                    <option value="RENTED">Hired-In Lease</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Fuel Type</label>
                  <select name="fuelType" defaultValue="DIESEL" className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 font-semibold">
                    <option value="DIESEL">Diesel (Gas Oil)</option>
                    <option value="BENZENE">Benzene / Gasoline</option>
                    <option value="ELECTRIC">Electric</option>
                  </select>
                </div>
              </div>
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end space-x-2">
                <button type="button" onClick={() => setActiveModal(null)} className="px-3 py-1.5 text-xs text-slate-600">Cancel</button>
                <button type="submit" disabled={isPending} className="px-4 py-1.5 text-xs font-semibold rounded-lg text-white bg-blue-600 hover:bg-blue-700">
                  {isPending ? "Registering..." : "Save Equipment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Update / Close Work Order */}
      {activeModal === "UPDATE_WORK_ORDER" && selectedRecordForEdit && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Wrench className="w-5 h-5 text-blue-600" />
                Update / Close Work Order: {selectedRecordForEdit.jobNumber}
              </h3>
              <button onClick={() => { setActiveModal(null); setSelectedRecordForEdit(null); }} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={(e) => handleFormAction((fd) => updateMaintenanceWorkOrder(selectedRecordForEdit.id, fd), e)} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Status</label>
                  <select name="status" defaultValue={selectedRecordForEdit.status || "CLOSED"} className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 font-semibold">
                    <option value="OPEN">Open (Pending)</option>
                    <option value="IN_PROGRESS">In Progress (Under Repair)</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="CLOSED">Closed & Verified</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Lead Mechanic</label>
                  <input type="text" name="mechanicName" defaultValue={selectedRecordForEdit.mechanicName || ""} className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Labor Cost (ETB)</label>
                  <input type="number" step="0.01" name="laborCost" defaultValue={selectedRecordForEdit.laborCost || 0} className="w-full px-3 py-2 text-xs font-mono border rounded-lg bg-white dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Parts Cost (ETB)</label>
                  <input type="number" step="0.01" name="partsCost" defaultValue={selectedRecordForEdit.partsCost || 0} className="w-full px-3 py-2 text-xs font-mono border rounded-lg bg-white dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Outsource (ETB)</label>
                  <input type="number" step="0.01" name="outsourcedCost" defaultValue={selectedRecordForEdit.outsourcedCost || 0} className="w-full px-3 py-2 text-xs font-mono border rounded-lg bg-white dark:bg-slate-800" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Payment Settlement Status</label>
                <select name="paymentStatus" defaultValue={selectedRecordForEdit.paymentStatus || "APPROVED"} className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 font-semibold">
                  <option value="PENDING">Pending Store / Finance Verification</option>
                  <option value="APPROVED">Approved & Disbursed</option>
                  <option value="PAID">Paid / Fully Settled</option>
                </select>
              </div>
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end space-x-2">
                <button type="button" onClick={() => { setActiveModal(null); setSelectedRecordForEdit(null); }} className="px-3 py-1.5 text-xs text-slate-600">Cancel</button>
                <button type="submit" disabled={isPending} className="px-4 py-1.5 text-xs font-semibold rounded-lg text-white bg-blue-600 hover:bg-blue-700">
                  {isPending ? "Updating..." : "Save Work Order"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Update PM Schedule */}
      {activeModal === "UPDATE_PM_MODAL" && selectedRecordForEdit && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Clock className="w-5 h-5 text-blue-600" />
                Log PM Service Execution: {selectedRecordForEdit.plateOrSerialNo}
              </h3>
              <button onClick={() => { setActiveModal(null); setSelectedRecordForEdit(null); }} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={(e) => handleFormAction((fd) => updatePMSchedule(selectedRecordForEdit.id, fd), e)} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Completed Service Type</label>
                  <select name="lastServiceType" defaultValue="A" className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 font-bold">
                    <option value="A">Service A (250 Hours Interval)</option>
                    <option value="B">Service B (500 Hours Interval)</option>
                    <option value="C">Service C (1,000 Hours Interval)</option>
                    <option value="D">Service D (2,000 Hours Major)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Service Meter Unit (SMU)</label>
                  <input type="number" step="0.1" name="currentReading" required defaultValue={selectedRecordForEdit.currentReading || 0} className="w-full px-3 py-2 text-xs font-mono font-bold border rounded-lg bg-white dark:bg-slate-800" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Next Service Target (SMU)</label>
                  <input type="number" step="0.1" name="nextServiceReading" required defaultValue={Number(selectedRecordForEdit.currentReading || 0) + 250} className="w-full px-3 py-2 text-xs font-mono font-bold border rounded-lg bg-white dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Schedule Status</label>
                  <select name="serviceStatus" defaultValue="ON_SCHEDULE" className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 font-semibold">
                    <option value="ON_SCHEDULE">On Schedule (Normal)</option>
                    <option value="DUE_SOON">Due Soon (Warning)</option>
                    <option value="UNDER_SERVICE">Currently Under Service</option>
                  </select>
                </div>
              </div>
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end space-x-2">
                <button type="button" onClick={() => { setActiveModal(null); setSelectedRecordForEdit(null); }} className="px-3 py-1.5 text-xs text-slate-600">Cancel</button>
                <button type="submit" disabled={isPending} className="px-4 py-1.5 text-xs font-semibold rounded-lg text-white bg-blue-600 hover:bg-blue-700">
                  {isPending ? "Updating..." : "Update PM Schedule"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Update Accident & Insurance Claim */}
      {activeModal === "UPDATE_ACCIDENT_MODAL" && selectedRecordForEdit && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-rose-600" />
                Update Accident & Insurance Claim: {selectedRecordForEdit.accidentNo}
              </h3>
              <button onClick={() => { setActiveModal(null); setSelectedRecordForEdit(null); }} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={(e) => handleFormAction((fd) => updateEquipmentAccident(selectedRecordForEdit.id, fd), e)} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Insurance Claim Status</label>
                  <select name="insuranceStatus" defaultValue={selectedRecordForEdit.insuranceStatus || "SURVEYED"} className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 font-semibold">
                    <option value="UNDER_INVESTIGATION">Under Investigation</option>
                    <option value="CLAIM_FILED">Claim Formally Filed</option>
                    <option value="SURVEYED">Surveyed by Adjuster</option>
                    <option value="APPROVED">Claim Approved by Insurer</option>
                    <option value="REIMBURSED">Settlement Reimbursed</option>
                    <option value="REJECTED">Claim Rejected</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Incident Workflow Status</label>
                  <select name="status" defaultValue={selectedRecordForEdit.status || "REPAIRING"} className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 font-semibold">
                    <option value="REPORTED">Reported</option>
                    <option value="REPAIRING">Under Repair in Garage</option>
                    <option value="RESOLVED">Resolved & Back to Fleet</option>
                    <option value="CLOSED">Closed File</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Actual Repair Cost (ETB)</label>
                  <input type="number" step="0.01" name="actualRepairCost" defaultValue={selectedRecordForEdit.actualRepairCost || 0} className="w-full px-3 py-2 text-xs font-mono font-bold border rounded-lg bg-white dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Insurance Settlement (ETB)</label>
                  <input type="number" step="0.01" name="insuranceSettlement" defaultValue={selectedRecordForEdit.insuranceSettlement || 0} className="w-full px-3 py-2 text-xs font-mono font-bold border rounded-lg bg-white dark:bg-slate-800" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Surveyor & Settlement Remarks</label>
                <textarea name="remarks" rows={2} defaultValue={selectedRecordForEdit.remarks || ""} placeholder="Notes from insurance adjuster inspection..." className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800" />
              </div>
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end space-x-2">
                <button type="button" onClick={() => { setActiveModal(null); setSelectedRecordForEdit(null); }} className="px-3 py-1.5 text-xs text-slate-600">Cancel</button>
                <button type="submit" disabled={isPending} className="px-4 py-1.5 text-xs font-semibold rounded-lg text-white bg-blue-600 hover:bg-blue-700">
                  {isPending ? "Saving..." : "Update Accident File"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add Auxiliary Rental Equipment */}
      {activeModal === "ADD_AUXILIARY" && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Cpu className="w-5 h-5 text-blue-600" />
                Register Rented Auxiliary Equipment
              </h3>
              <button onClick={() => setActiveModal(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={(e) => handleFormAction(logAuxiliaryRental, e)} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Equipment Name *</label>
                  <input type="text" name="equipmentName" required placeholder="e.g. Atlas Copco 500 CFM Compressor" className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 font-medium" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Type *</label>
                  <select name="equipmentType" defaultValue="COMPRESSOR" className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 font-semibold">
                    <option value="COMPRESSOR">Air Compressor</option>
                    <option value="GENERATOR">Diesel Generator</option>
                    <option value="DEWATERING_PUMP">Dewatering Pump</option>
                    <option value="WELDING_GENERATOR">Welding Generator</option>
                    <option value="LIGHT_TOWER">Mobile Light Tower</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Serial / Plate Tag *</label>
                  <input type="text" name="serialOrPlateNo" required placeholder="e.g. SN-84912 / AUX-01" className="w-full px-3 py-2 text-xs font-mono font-bold border rounded-lg bg-white dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Lessor / Supplier *</label>
                  <input type="text" name="supplierName" required placeholder="Supplier Name" className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Daily Rate (ETB)</label>
                  <input type="number" step="0.01" name="dailyRate" defaultValue="0" className="w-full px-2 py-1.5 text-xs font-mono border rounded bg-white dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Monthly Rate (ETB)</label>
                  <input type="number" step="0.01" name="monthlyRate" defaultValue="0" className="w-full px-2 py-1.5 text-xs font-mono border rounded bg-white dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Fuel Mode</label>
                  <select name="fuelMode" defaultValue="DRY_LEASE" className="w-full px-2 py-1.5 text-xs border rounded bg-white dark:bg-slate-800 font-semibold">
                    <option value="DRY_LEASE">Dry Lease</option>
                    <option value="WET_LEASE">Wet Lease</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Project Assignment</label>
                  <select name="projectId" className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800">
                    <option value="">Central Depot / Unassigned</option>
                    {initialData.projects.map((p) => (
                      <option key={p.id} value={p.id}>{p.code} - {p.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Initial Opening Hours</label>
                  <input type="number" step="0.1" name="openingHours" defaultValue="0" className="w-full px-3 py-2 text-xs font-mono border rounded-lg bg-white dark:bg-slate-800" />
                </div>
              </div>
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end space-x-2">
                <button type="button" onClick={() => setActiveModal(null)} className="px-3 py-1.5 text-xs text-slate-600">Cancel</button>
                <button type="submit" disabled={isPending} className="px-4 py-1.5 text-xs font-semibold rounded-lg text-white bg-blue-600 hover:bg-blue-700">
                  {isPending ? "Registering..." : "Save Auxiliary Equipment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

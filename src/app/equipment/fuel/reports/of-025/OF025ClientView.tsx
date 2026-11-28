"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Fuel,
  Gauge,
  Truck,
  Droplets,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Clock,
  Printer,
  ShieldCheck,
  FileText,
  DollarSign,
  Activity,
  Layers,
  MapPin,
  Search,
  Filter,
  Download,
  Plus,
  RefreshCw,
  Phone,
  User,
  SlidersHorizontal,
  ChevronRight,
  TrendingDown,
  TrendingUp,
  Warehouse,
  CreditCard,
  FileSpreadsheet,
  ArrowLeft,
  Eye,
  X,
  AlertOctagon,
  Award,
  Flame,
} from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  buildOF025FuelExcelXml,
  downloadStyledExcelFile,
  OF025FuelDispenseItem,
  OF025FuelBowserItem,
  OF025DipstickAuditItem,
} from "@/lib/styledExcelExport";

export interface SerializedFuelBowser {
  id: string;
  bowserCode: string;
  name: string;
  bowserType: string;
  plateNumber?: string | null;
  capacityLiters: number;
  currentFuelBalance: number;
  meterCurrentTotalizer: number;
  dispenserFlowMeterNo?: string | null;
  assignedDriver?: string | null;
  assignedDriverPhone?: string | null;
  status: string;
  projectId: string;
  projectName: string;
  projectCode: string;
}

export interface SerializedFuelDispenseLog {
  id: string;
  voucherNumber: string;
  bowserId: string;
  bowserCode: string;
  projectId: string;
  projectName: string;
  projectCode: string;
  equipmentId?: string | null;
  equipmentCode: string;
  equipmentName: string;
  equipmentCategory: string;
  dispenseDate: string;
  meterBefore: number;
  meterAfter: number;
  quantityLiters: number;
  unitPriceETB: number;
  totalValueETB: number;
  currentSMU?: number | null;
  previousSMU?: number | null;
  currentOdometer?: number | null;
  previousOdometer?: number | null;
  operatingHoursDiff?: number | null;
  distanceDiffKm?: number | null;
  burnRatePerHour?: number | null;
  efficiencyKmPerL?: number | null;
  benchmarkRate?: number | null;
  anomalyStatus: string;
  workActivity: string;
  siteLocation: string;
  equipmentOperator: string;
  dispenserOperator: string;
  verifiedBy?: string | null;
  approvedBy?: string | null;
  status: string;
  remarks?: string | null;
}

export interface SerializedFuelIntake {
  id: string;
  intakeNumber: string;
  bowserId: string;
  bowserCode: string;
  supplierName: string;
  deliveryNoteNumber: string;
  quantityLiters: number;
  unitPriceETB: number;
  totalCostETB: number;
  intakeDate: string;
  meterReadingBefore?: number | null;
  meterReadingAfter?: number | null;
  densityCheck?: number | null;
  waterDipCheck: boolean;
  receivedBy: string;
  verifiedBy?: string | null;
  remarks?: string | null;
}

export interface SerializedDipstickAudit {
  id: string;
  auditCode: string;
  bowserId: string;
  bowserCode: string;
  auditDate: string;
  shiftType: string;
  dipstickHeightCm: number;
  dipstickLiters: number;
  ledgerExpectedBalance: number;
  varianceLiters: number;
  variancePercentage: number;
  flowMeterReading: number;
  auditVerdict: string;
  inspectorName: string;
  bowserOperatorName: string;
  notes?: string | null;
}

interface ProjectOption {
  id: string;
  name: string;
  code: string;
}

interface Props {
  bowsers: SerializedFuelBowser[];
  dispenseLogs: SerializedFuelDispenseLog[];
  intakes: SerializedFuelIntake[];
  reconciliations: SerializedDipstickAudit[];
  projects: ProjectOption[];
}

const ANOMALY_MAP: Record<
  string,
  { label: string; badgeClass: string; desc: string }
> = {
  NORMAL: {
    label: "Normal Consumption",
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-300 font-bold",
    desc: "Machine fuel burn rate matches expected operating telemetry curve.",
  },
  HIGH_CONSUMPTION: {
    label: "High Burn Rate Alert",
    badgeClass: "bg-amber-100 text-amber-800 border-amber-300 font-bold",
    desc: "Fuel burn rate exceeds machine class benchmark by >25%. Inspection required.",
  },
  SUSPECTED_THEFT_OR_LEAK: {
    label: "Suspected Siphon / Leak",
    badgeClass: "bg-rose-100 text-rose-800 border-rose-300 font-black",
    desc: "Abnormal fuel loss or zero SMU increase detected. Security audit flagged.",
  },
  LOW_UTILIZATION: {
    label: "Low Engine Load",
    badgeClass: "bg-blue-100 text-blue-800 border-blue-300 font-medium",
    desc: "Machine idling or light duty duty-cycle.",
  },
};

const CATEGORY_NAMES: Record<string, string> = {
  HEAVY_EXCAVATOR: "Hydraulic Excavator (20-40T)",
  BULLDOZER: "Crawler Bulldozer (D7/D8)",
  WHEEL_LOADER: "Wheel Loader (3-5m³)",
  MOTOR_GRADER: "Motor Grader (Cat 140/160)",
  DUMP_TRUCK: "Heavy Dump Truck (25-40T)",
  GENERATOR: "Diesel Power Generator",
  CRUSHER: "Stationary / Mobile Crusher",
  LIGHT_VEHICLE: "Site Utility Vehicle / Pickup",
};

export function OF025ClientView({
  bowsers,
  dispenseLogs,
  intakes,
  reconciliations,
  projects,
}: Props) {
  const companySettings = useCompanySettings();
  const companyAm = companySettings.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const companyEn = companySettings.companyNameEn || "TNT CONSTRUCTION & TRADING";

  // Tab State
  const [activeTab, setActiveTab] = useState<
    "dispense" | "bowsers" | "intakes" | "dipstick" | "telemetry"
  >("dispense");

  // Filter State
  const [selectedProjectId, setSelectedProjectId] = useState<string>("ALL");
  const [selectedBowserId, setSelectedBowserId] = useState<string>("ALL");
  const [selectedAnomaly, setSelectedAnomaly] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [inspectLog, setInspectLog] =
    useState<SerializedFuelDispenseLog | null>(null);
  const [inspectBowser, setInspectBowser] =
    useState<SerializedFuelBowser | null>(null);

  // Filtered Dispense Logs
  const filteredLogs = useMemo(() => {
    return dispenseLogs.filter((log) => {
      if (selectedProjectId !== "ALL" && log.projectId !== selectedProjectId) {
        return false;
      }
      if (selectedBowserId !== "ALL" && log.bowserId !== selectedBowserId) {
        return false;
      }
      if (selectedAnomaly !== "ALL" && log.anomalyStatus !== selectedAnomaly) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          log.voucherNumber.toLowerCase().includes(q) ||
          log.equipmentCode.toLowerCase().includes(q) ||
          log.equipmentName.toLowerCase().includes(q) ||
          log.bowserCode.toLowerCase().includes(q) ||
          log.workActivity.toLowerCase().includes(q) ||
          log.equipmentOperator.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [dispenseLogs, selectedProjectId, selectedBowserId, selectedAnomaly, searchQuery]);

  // Filtered Bowsers
  const filteredBowsers = useMemo(() => {
    return bowsers.filter((b) => {
      if (selectedProjectId !== "ALL" && b.projectId !== selectedProjectId) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          b.bowserCode.toLowerCase().includes(q) ||
          b.name.toLowerCase().includes(q) ||
          b.projectName.toLowerCase().includes(q) ||
          (b.assignedDriver && b.assignedDriver.toLowerCase().includes(q));
        if (!match) return false;
      }
      return true;
    });
  }, [bowsers, selectedProjectId, searchQuery]);

  // Filtered Intakes
  const filteredIntakes = useMemo(() => {
    return intakes.filter((i) => {
      if (selectedProjectId !== "ALL" && i.bowserId) {
        const b = bowsers.find((bw) => bw.id === i.bowserId);
        if (b && b.projectId !== selectedProjectId) return false;
      }
      return true;
    });
  }, [intakes, selectedProjectId, bowsers]);

  // Aggregated KPIs
  const kpis = useMemo(() => {
    const totalDispensedLiters = filteredLogs.reduce(
      (s, l) => s + l.quantityLiters,
      0
    );
    const totalDispensedValueETB = filteredLogs.reduce(
      (s, l) => s + l.totalValueETB,
      0
    );
    const totalBowserStockLiters = filteredBowsers.reduce(
      (s, b) => s + b.currentFuelBalance,
      0
    );
    const anomalyAlertsCount = filteredLogs.filter(
      (l) => l.anomalyStatus !== "NORMAL"
    ).length;

    const burnRates = filteredLogs
      .filter((l) => l.burnRatePerHour && l.burnRatePerHour > 0)
      .map((l) => l.burnRatePerHour!);
    const averageBurnRateLitersHr =
      burnRates.length > 0
        ? burnRates.reduce((a, b) => a + b, 0) / burnRates.length
        : 22.5;

    return {
      totalDispensedLiters,
      totalDispensedValueETB,
      totalBowserStockLiters,
      anomalyAlertsCount,
      averageBurnRateLitersHr,
      logsCount: filteredLogs.length,
    };
  }, [filteredLogs, filteredBowsers]);

  // Export Excel
  const handleExportExcel = () => {
    const exportLogs: OF025FuelDispenseItem[] = filteredLogs.map((l) => ({
      id: l.id,
      voucherNumber: l.voucherNumber,
      bowserCode: l.bowserCode,
      projectName: l.projectName,
      projectCode: l.projectCode,
      equipmentCode: l.equipmentCode,
      equipmentName: l.equipmentName,
      equipmentCategory: l.equipmentCategory,
      dispenseDate: l.dispenseDate,
      meterBefore: l.meterBefore,
      meterAfter: l.meterAfter,
      quantityLiters: l.quantityLiters,
      unitPriceETB: l.unitPriceETB,
      totalValueETB: l.totalValueETB,
      currentSMU: l.currentSMU,
      previousSMU: l.previousSMU,
      currentOdometer: l.currentOdometer,
      previousOdometer: l.previousOdometer,
      operatingHoursDiff: l.operatingHoursDiff,
      distanceDiffKm: l.distanceDiffKm,
      burnRatePerHour: l.burnRatePerHour,
      efficiencyKmPerL: l.efficiencyKmPerL,
      benchmarkRate: l.benchmarkRate,
      anomalyStatus: l.anomalyStatus,
      workActivity: l.workActivity,
      siteLocation: l.siteLocation,
      equipmentOperator: l.equipmentOperator,
      dispenserOperator: l.dispenserOperator,
      verifiedBy: l.verifiedBy,
      approvedBy: l.approvedBy,
      status: l.status,
      remarks: l.remarks,
    }));

    const exportBowsers: OF025FuelBowserItem[] = filteredBowsers.map((b) => ({
      id: b.id,
      bowserCode: b.bowserCode,
      name: b.name,
      bowserType: b.bowserType,
      plateNumber: b.plateNumber,
      capacityLiters: b.capacityLiters,
      currentFuelBalance: b.currentFuelBalance,
      meterCurrentTotalizer: b.meterCurrentTotalizer,
      assignedDriver: b.assignedDriver,
      assignedDriverPhone: b.assignedDriverPhone,
      projectName: b.projectName,
      projectCode: b.projectCode,
      status: b.status,
    }));

    const exportDipsticks: OF025DipstickAuditItem[] = reconciliations.map(
      (d) => ({
        id: d.id,
        auditCode: d.auditCode,
        bowserCode: d.bowserCode,
        auditDate: d.auditDate,
        shiftType: d.shiftType,
        dipstickHeightCm: d.dipstickHeightCm,
        dipstickLiters: d.dipstickLiters,
        ledgerExpectedBalance: d.ledgerExpectedBalance,
        varianceLiters: d.varianceLiters,
        variancePercentage: d.variancePercentage,
        flowMeterReading: d.flowMeterReading,
        auditVerdict: d.auditVerdict,
        inspectorName: d.inspectorName,
        bowserOperatorName: d.bowserOperatorName,
        notes: d.notes,
      })
    );

    const prj =
      selectedProjectId !== "ALL"
        ? projects.find((p) => p.id === selectedProjectId)
        : null;

    const xml = buildOF025FuelExcelXml(
      {
        reportDate: new Date().toISOString().split("T")[0],
        projectName: prj ? prj.name : "All Heavy Fleet Operations",
        projectCode: prj ? prj.code : "FLEET-PORTFOLIO",
        dispenseLogs: exportLogs,
        bowsers: exportBowsers,
        reconciliations: exportDipsticks,
        totalDispensedLiters: kpis.totalDispensedLiters,
        totalDispensedValueETB: kpis.totalDispensedValueETB,
        totalBowserStockLiters: kpis.totalBowserStockLiters,
        anomalyAlertsCount: kpis.anomalyAlertsCount,
        averageBurnRateLitersHr: kpis.averageBurnRateLitersHr,
      },
      { companyNameAm: companyAm, companyNameEn: companyEn }
    );

    downloadStyledExcelFile(
      xml,
      `OF-025-Machinery-Fuel-Logistics-${new Date().toISOString().split("T")[0]}`
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Top Header & Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/equipment/fuel"
            className="p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition shadow-2xs"
            title="Back to Fuel Management"
          >
            <ArrowLeft className="w-5 h-5 text-slate-700 dark:text-slate-300" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 px-2.5 py-0.5 rounded-full border border-amber-200 dark:border-amber-900">
                Form OF/AGA/EAMD/025 &bull; Model FL-01
              </span>
              <span className="text-xs text-slate-500 font-mono">
                Form OF-033 Standard &bull; Plant Telemetry &amp; Dipstick Reconciliations
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mt-1">
              Machinery Fuel Dispense, Bowser Logistics &amp; Telemetry Audit Dossier
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              የማሽነሪዎች የነዳጅ ፍጆታ፣ የተንቀሳቃሽ ቦቴዎች እና የዲፖዎች ቁጥጥር ማህደር — Daily Fuel Issue Vouchers (OF-033), Machine Burn Rate Telemetry (L/hr), Bulk Intakes &amp; Tank Dipstick Audits.
            </p>
          </div>
        </div>

        {/* Global Actions */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => window.print()}
            className="px-3.5 py-2 text-xs font-bold bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-xl shadow-2xs transition flex items-center gap-1.5"
            title="Print Official Fuel Log Dossier"
          >
            <Printer className="w-4 h-4 text-slate-600 dark:text-slate-400" />
            Print Fuel Audit
          </button>
          <button
            onClick={handleExportExcel}
            className="px-4 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl shadow-md transition flex items-center gap-1.5"
            title="Export High-Precision Styled Excel (OF-025)"
          >
            <FileSpreadsheet className="w-4 h-4" /> Export Styled Excel (XML)
          </button>
        </div>
      </div>

      {/* Corporate Letterhead Banner & 5 KPI Cards */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-2xs">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-4">
            <CompanyLogo className="h-12 w-auto object-contain" />
            <div>
              <div className="text-lg font-black text-slate-900 dark:text-white tracking-wide">
                {companyAm} &bull; {companyEn}
              </div>
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                Equipment &amp; Automotive Maintenance Directorate (EAMD) &bull; Plant Fuel Logistics Division
              </div>
            </div>
          </div>
          <div className="text-right text-xs space-y-1">
            <div className="font-mono text-slate-500">
              Form Reference: <span className="font-bold text-slate-900 dark:text-white">OF/AGA/EAMD/025</span>
            </div>
            <div className="font-mono text-slate-500">
              Audit Standard: <span className="font-bold text-amber-600">ERA Fleet &bull; ISO 14001 &bull; OF-033</span>
            </div>
            <div className="text-slate-400 text-[11px]">
              Dossier Generated: {new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
            </div>
          </div>
        </div>

        {/* 5 KPI Metric Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 pt-4">
          <div className="p-3.5 bg-blue-50/70 dark:bg-blue-950/30 rounded-xl border border-blue-200 dark:border-blue-900/50">
            <div className="text-[11px] font-semibold text-blue-700 dark:text-blue-400 uppercase tracking-wide flex items-center gap-1.5">
              <Droplets className="w-3.5 h-3.5" /> Total Fuel Dispensed
            </div>
            <div className="text-lg font-black text-blue-950 dark:text-blue-100 mt-1">
              {kpis.totalDispensedLiters.toLocaleString("en-US", {
                minimumFractionDigits: 1,
                maximumFractionDigits: 1,
              })}{" "}
              <span className="text-xs font-normal text-blue-700">Liters</span>
            </div>
            <div className="text-[10px] text-blue-600 mt-0.5">
              Across {kpis.logsCount} machine issuances
            </div>
          </div>

          <div className="p-3.5 bg-amber-50/70 dark:bg-amber-950/30 rounded-xl border border-amber-200 dark:border-amber-900/50">
            <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wide flex items-center gap-1.5">
              <DollarSign className="w-3.5 h-3.5" /> Total Fuel Value (ETB)
            </div>
            <div className="text-lg font-black text-amber-950 dark:text-amber-100 mt-1">
              {kpis.totalDispensedValueETB.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{" "}
              <span className="text-xs font-normal text-amber-700">ETB</span>
            </div>
            <div className="text-[10px] text-amber-600 mt-0.5">
              Valued at site wholesale tariff
            </div>
          </div>

          <div className="p-3.5 bg-emerald-50/70 dark:bg-emerald-950/30 rounded-xl border border-emerald-200 dark:border-emerald-900/50">
            <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wide flex items-center gap-1.5">
              <Warehouse className="w-3.5 h-3.5" /> Active Bowser Stocks
            </div>
            <div className="text-lg font-black text-emerald-950 dark:text-emerald-100 mt-1">
              {kpis.totalBowserStockLiters.toLocaleString("en-US", {
                minimumFractionDigits: 1,
                maximumFractionDigits: 1,
              })}{" "}
              <span className="text-xs font-normal text-emerald-700">Liters</span>
            </div>
            <div className="text-[10px] text-emerald-600 mt-0.5 font-bold">
              In {filteredBowsers.length} mobile bowser tankers
            </div>
          </div>

          <div className="p-3.5 bg-purple-50/70 dark:bg-purple-950/30 rounded-xl border border-purple-200 dark:border-purple-900/50">
            <div className="text-[11px] font-semibold text-purple-700 dark:text-purple-400 uppercase tracking-wide flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5" /> Fleet Avg Burn Rate
            </div>
            <div className="text-lg font-black text-purple-950 dark:text-purple-100 mt-1">
              {kpis.averageBurnRateLitersHr.toFixed(1)}{" "}
              <span className="text-xs font-normal text-purple-700">L/hr</span>
            </div>
            <div className="text-[10px] text-purple-600 mt-0.5 font-bold">
              Hourly consumption telemetry
            </div>
          </div>

          <div className="p-3.5 bg-rose-50/70 dark:bg-rose-950/30 rounded-xl border border-rose-200 dark:border-rose-900/50 col-span-2 md:col-span-1">
            <div className="text-[11px] font-semibold text-rose-700 dark:text-rose-400 uppercase tracking-wide flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" /> Anomaly &amp; Siphon Alerts
            </div>
            <div className="text-lg font-black text-rose-950 dark:text-rose-100 mt-1">
              {kpis.anomalyAlertsCount} Flagged
            </div>
            <div className="text-[10px] text-rose-600 mt-0.5 font-bold">
              {kpis.anomalyAlertsCount === 0
                ? "✓ 100% Normal Fleet Telemetry"
                : "⚠ Over-consumption Investigation"}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs & Search Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-2xs space-y-4">
        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setActiveTab("dispense")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                activeTab === "dispense"
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
              }`}
            >
              <Fuel className="w-3.5 h-3.5" />
              1. Fuel Issuance Logs (OF-033) ({filteredLogs.length})
            </button>
            <button
              onClick={() => setActiveTab("bowsers")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                activeTab === "bowsers"
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
              }`}
            >
              <Truck className="w-3.5 h-3.5" />
              2. Mobile Bowsers &amp; Tanks ({filteredBowsers.length})
            </button>
            <button
              onClick={() => setActiveTab("intakes")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                activeTab === "intakes"
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
              }`}
            >
              <Droplets className="w-3.5 h-3.5" />
              3. Bulk Intakes &amp; Waybills ({filteredIntakes.length})
            </button>
            <button
              onClick={() => setActiveTab("dipstick")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                activeTab === "dipstick"
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              4. Tank Dipstick Reconciliations ({reconciliations.length})
            </button>
            <button
              onClick={() => setActiveTab("telemetry")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                activeTab === "telemetry"
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
              }`}
            >
              <Gauge className="w-3.5 h-3.5" />
              5. Plant Telemetry &amp; Benchmarks
            </button>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          {/* Project Filter */}
          <div>
            <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
              Project Corridor
            </label>
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="w-full text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
            >
              <option value="ALL">All Projects ({projects.length})</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} - {p.name}
                </option>
              ))}
            </select>
          </div>

          {/* Bowser Filter */}
          <div>
            <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
              Bowser Unit
            </label>
            <select
              value={selectedBowserId}
              onChange={(e) => setSelectedBowserId(e.target.value)}
              className="w-full text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
            >
              <option value="ALL">All Bowsers &amp; Tanks</option>
              {bowsers.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.bowserCode} - {b.name}
                </option>
              ))}
            </select>
          </div>

          {/* Anomaly Filter */}
          <div>
            <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
              Telemetry Status
            </label>
            <select
              value={selectedAnomaly}
              onChange={(e) => setSelectedAnomaly(e.target.value)}
              className="w-full text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
            >
              <option value="ALL">All Telemetry Statuses</option>
              {Object.entries(ANOMALY_MAP).map(([k, meta]) => (
                <option key={k} value={k}>
                  {meta.label}
                </option>
              ))}
            </select>
          </div>

          {/* Search Query */}
          <div>
            <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
              Search Voucher / Machine / Operator
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search FIV №, Machine code, Cat 330D, Operator..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl pl-9 pr-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* TAB 1: FUEL ISSUANCE LOGS (FORM OF-033) */}
      {activeTab === "dispense" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xs overflow-hidden">
          <div className="p-4 bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide flex items-center gap-2">
              <Fuel className="w-4 h-4 text-amber-600" />
              Machinery Fuel Dispense Vouchers (Form OF/TNT/EQP/033 Standard)
            </div>
            <div className="text-xs text-slate-500">
              Showing {filteredLogs.length} of {dispenseLogs.length} issuances
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                  <th className="py-3 px-3 text-center w-12">№</th>
                  <th className="py-3 px-3 whitespace-nowrap">Voucher № &amp; Date</th>
                  <th className="py-3 px-3">Bowser &amp; Project</th>
                  <th className="py-3 px-3">Equipment Machinery</th>
                  <th className="py-3 px-3">Work Station &amp; Activity</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Quantity (L)</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Total Value (ETB)</th>
                  <th className="py-3 px-3 text-center">SMU / Odo</th>
                  <th className="py-3 px-3 text-center">Burn Rate</th>
                  <th className="py-3 px-3 text-center">Telemetry Status</th>
                  <th className="py-3 px-3 text-center w-16">View</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredLogs.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="py-12 text-center text-slate-400">
                      No machinery fuel dispense logs match the selected filter.
                    </td>
                  </tr>
                ) : (
                  filteredLogs.map((l, idx) => {
                    const anomalyMeta =
                      ANOMALY_MAP[l.anomalyStatus] || ANOMALY_MAP.NORMAL;

                    return (
                      <tr
                        key={l.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition"
                      >
                        <td className="py-3.5 px-3 text-center font-mono text-slate-400">
                          {idx + 1}
                        </td>
                        <td className="py-3.5 px-3 whitespace-nowrap font-mono">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {l.voucherNumber}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            {formatDeterministicDate(l.dispenseDate)}
                          </div>
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="font-mono font-bold text-blue-700 dark:text-blue-300">
                            {l.bowserCode}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            {l.projectCode} &bull; {l.projectName}
                          </div>
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {l.equipmentCode}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            {l.equipmentName}
                          </div>
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="font-medium text-slate-800 dark:text-slate-200">
                            {l.workActivity}
                          </div>
                          <div className="text-[10px] text-slate-500 font-mono">
                            {l.siteLocation} &bull; Op: {l.equipmentOperator}
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                          {l.quantityLiters.toLocaleString("en-US", {
                            minimumFractionDigits: 1,
                            maximumFractionDigits: 1,
                          })}{" "}
                          L
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono font-bold text-amber-700 dark:text-amber-400 whitespace-nowrap">
                          {l.totalValueETB.toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </td>
                        <td className="py-3.5 px-3 text-center font-mono text-[11px]">
                          {l.currentSMU ? (
                            <span>{l.currentSMU} hrs</span>
                          ) : l.currentOdometer ? (
                            <span>{l.currentOdometer} km</span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-3.5 px-3 text-center font-mono">
                          {l.burnRatePerHour ? (
                            <div className="font-bold text-slate-900 dark:text-white">
                              {l.burnRatePerHour.toFixed(1)} L/hr
                              {l.benchmarkRate && (
                                <span className="text-[10px] text-slate-400 block font-normal">
                                  Bench: {l.benchmarkRate}
                                </span>
                              )}
                            </div>
                          ) : l.efficiencyKmPerL ? (
                            <div className="font-bold text-slate-900 dark:text-white">
                              {l.efficiencyKmPerL.toFixed(2)} km/L
                            </div>
                          ) : (
                            <span className="text-slate-400 text-[10px]">No tele</span>
                          )}
                        </td>
                        <td className="py-3.5 px-3 text-center whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] border ${anomalyMeta.badgeClass}`}
                          >
                            {anomalyMeta.label}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 text-center">
                          <button
                            onClick={() => setInspectLog(l)}
                            className="p-1.5 text-slate-600 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 rounded-lg transition"
                            title="Inspect Voucher & Telemetry Slip"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
              {filteredLogs.length > 0 && (
                <tfoot>
                  <tr className="bg-slate-100 dark:bg-slate-800 font-bold border-t-2 border-slate-300 dark:border-slate-700">
                    <td colSpan={5} className="py-3 px-3 text-right">
                      TOTAL FUEL DISPENSED:
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-emerald-700">
                      {kpis.totalDispensedLiters.toLocaleString("en-US", {
                        minimumFractionDigits: 1,
                      })}{" "}
                      L
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-amber-700">
                      {kpis.totalDispensedValueETB.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                      })}{" "}
                      ETB
                    </td>
                    <td colSpan={2} className="text-center font-mono">
                      Avg: {kpis.averageBurnRateLitersHr.toFixed(1)} L/hr
                    </td>
                    <td colSpan={2} />
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: MOBILE BOWSERS & STORAGE TANKS */}
      {activeTab === "bowsers" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xs overflow-hidden">
          <div className="p-4 bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide flex items-center gap-2">
              <Truck className="w-4 h-4 text-blue-600" />
              Mobile Bowser Tankers &amp; Static Depot Storage Inventory
            </div>
            <div className="text-xs text-slate-500">
              {filteredBowsers.length} active fleet tankers registered
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                  <th className="py-3 px-3 text-center w-12">№</th>
                  <th className="py-3 px-3 whitespace-nowrap">Bowser Code</th>
                  <th className="py-3 px-3">Vehicle / Tank Asset</th>
                  <th className="py-3 px-3">Project Site</th>
                  <th className="py-3 px-3 text-right">Capacity (L)</th>
                  <th className="py-3 px-3 text-right">Physical Balance (L)</th>
                  <th className="py-3 px-3 text-right">Flow Meter Totalizer</th>
                  <th className="py-3 px-3">Assigned Driver / Technician</th>
                  <th className="py-3 px-3 text-center">Status</th>
                  <th className="py-3 px-3 text-center w-16">Audit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredBowsers.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-12 text-center text-slate-400">
                      No fuel bowsers or static tanks found.
                    </td>
                  </tr>
                ) : (
                  filteredBowsers.map((b, idx) => (
                    <tr
                      key={b.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition"
                    >
                      <td className="py-3 px-3 text-center font-mono text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-blue-700 dark:text-blue-300">
                        {b.bowserCode}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {b.name}
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono">
                          {b.plateNumber || "Static Storage Tank"} &bull; {b.bowserType}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-800 dark:text-slate-200">
                          {b.projectCode}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {b.projectName}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-slate-800 dark:text-slate-200">
                        {b.capacityLiters.toLocaleString()} L
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400">
                        {b.currentFuelBalance.toLocaleString()} L
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-slate-700 dark:text-slate-300">
                        {b.meterCurrentTotalizer.toLocaleString()} L
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-medium text-slate-800 dark:text-slate-200">
                          {b.assignedDriver || "Bowser Custodian"}
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono">
                          {b.assignedDriverPhone || "No direct phone"}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                          {b.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <button
                          onClick={() => setInspectBowser(b)}
                          className="p-1.5 text-slate-600 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 rounded-lg transition"
                          title="Inspect Bowser Status"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: BULK INTAKES & WAYBILLS */}
      {activeTab === "intakes" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xs overflow-hidden">
          <div className="p-4 bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide flex items-center gap-2">
              <Droplets className="w-4 h-4 text-emerald-600" />
              Bulk Fuel Intakes &amp; Supplier Delivery Notes (TotalEnergies / NOC / OLA)
            </div>
            <div className="text-xs text-slate-500">
              {filteredIntakes.length} fuel replenishment deliveries
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                  <th className="py-3 px-3 text-center w-12">№</th>
                  <th className="py-3 px-3 whitespace-nowrap">Intake № &amp; Date</th>
                  <th className="py-3 px-3">Bowser Destination</th>
                  <th className="py-3 px-3">Fuel Supplier</th>
                  <th className="py-3 px-3">Waybill / Delivery Note</th>
                  <th className="py-3 px-3 text-right">Liters Delivered</th>
                  <th className="py-3 px-3 text-right">Unit Price (ETB)</th>
                  <th className="py-3 px-3 text-right">Total Cost (ETB)</th>
                  <th className="py-3 px-3 text-center">Density Check</th>
                  <th className="py-3 px-3">Received By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredIntakes.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-12 text-center text-slate-400">
                      No bulk fuel intakes recorded.
                    </td>
                  </tr>
                ) : (
                  filteredIntakes.map((i, idx) => (
                    <tr
                      key={i.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition"
                    >
                      <td className="py-3 px-3 text-center font-mono text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap font-mono">
                        <div className="font-bold text-emerald-700 dark:text-emerald-400">
                          {i.intakeNumber}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {formatDeterministicDate(i.intakeDate)}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-blue-700">
                        {i.bowserCode}
                      </td>
                      <td className="py-3 px-3 font-bold text-slate-900 dark:text-white">
                        {i.supplierName}
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-600 dark:text-slate-400">
                        {i.deliveryNoteNumber}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400">
                        {i.quantityLiters.toLocaleString()} L
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-slate-700 dark:text-slate-300">
                        {i.unitPriceETB.toFixed(2)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-amber-700 dark:text-amber-400">
                        {i.totalCostETB.toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-3 px-3 text-center font-mono">
                        {i.densityCheck ? `${i.densityCheck} kg/L` : "—"}
                      </td>
                      <td className="py-3 px-3 text-slate-700 dark:text-slate-300">
                        {i.receivedBy}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: DIPSTICK AUDITS */}
      {activeTab === "dipstick" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xs overflow-hidden">
          <div className="p-4 bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-purple-600" />
              Physical Tank Dipstick Reconciliations &amp; Evaporative Variance Audits
            </div>
            <div className="text-xs text-slate-500">
              {reconciliations.length} physical dip audits conducted
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                  <th className="py-3 px-3 text-center w-12">№</th>
                  <th className="py-3 px-3 whitespace-nowrap">Audit Code &amp; Date</th>
                  <th className="py-3 px-3">Bowser Unit</th>
                  <th className="py-3 px-3 text-center">Dip Height (cm)</th>
                  <th className="py-3 px-3 text-right">Physical Dip (L)</th>
                  <th className="py-3 px-3 text-right">Ledger Expected (L)</th>
                  <th className="py-3 px-3 text-right">Variance (L / %)</th>
                  <th className="py-3 px-3 text-right">Flow Meter Totalizer</th>
                  <th className="py-3 px-3 text-center">Audit Verdict</th>
                  <th className="py-3 px-3">Inspector Auditor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {reconciliations.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-12 text-center text-slate-400">
                      No tank dipstick audits recorded.
                    </td>
                  </tr>
                ) : (
                  reconciliations.map((d, idx) => {
                    const isAcceptable =
                      d.auditVerdict === "ACCEPTABLE_TOLERANCE";

                    return (
                      <tr
                        key={d.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition"
                      >
                        <td className="py-3 px-3 text-center font-mono text-slate-400">
                          {idx + 1}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap font-mono">
                          <div className="font-bold text-purple-700 dark:text-purple-300">
                            {d.auditCode}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            {formatDeterministicDate(d.auditDate)} ({d.shiftType})
                          </div>
                        </td>
                        <td className="py-3 px-3 font-mono font-bold text-blue-700">
                          {d.bowserCode}
                        </td>
                        <td className="py-3 px-3 text-center font-mono font-bold">
                          {d.dipstickHeightCm} cm
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400">
                          {d.dipstickLiters.toLocaleString()} L
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-slate-700 dark:text-slate-300">
                          {d.ledgerExpectedBalance.toLocaleString()} L
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-slate-800 dark:text-slate-200">
                          {d.varianceLiters} L ({d.variancePercentage.toFixed(2)}%)
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-slate-600 dark:text-slate-400">
                          {d.flowMeterReading.toLocaleString()} L
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              isAcceptable
                                ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                                : "bg-rose-100 text-rose-800 border border-rose-300"
                            }`}
                          >
                            {d.auditVerdict}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-slate-700 dark:text-slate-300">
                          {d.inspectorName}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: TELEMETRY BENCHMARKS */}
      {activeTab === "telemetry" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-2xs space-y-6">
          <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
            <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Gauge className="w-5 h-5 text-amber-600" />
              Heavy Machinery Fuel Telemetry &amp; Consumption Standards
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Ethiopian Roads Administration (ERA) Fleet Performance Directives &amp; Caterpillar/Komatsu OEM Benchmarks.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-amber-50/50 dark:bg-amber-950/20 rounded-xl border border-amber-200 dark:border-amber-900/40 space-y-2">
              <div className="text-xs font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-amber-600" />
                Heavy Excavators &amp; Dozers
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                Standard baseline for 30T Excavators (Cat 330D, Komatsu PC300) is 22.0 - 26.0 L/hr. Bulldozers (D7R/D8T) benchmark at 28.0 - 35.0 L/hr. Burn rates exceeding 30% trigger mandatory air filter inspection, injector calibration, and turbo check.
              </p>
            </div>

            <div className="p-4 bg-blue-50/50 dark:bg-blue-950/20 rounded-xl border border-blue-200 dark:border-blue-900/40 space-y-2">
              <div className="text-xs font-bold text-blue-900 dark:text-blue-200 flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-blue-600" />
                Haulage Tippers &amp; Dump Trucks
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                Sinotruk Howo and Volvo FMX 25-ton tippers operate at 2.4 - 2.8 km/L on gravel haul routes, and 3.0 - 3.4 km/L on paved surfaces. Fuel dispensers must record odometer readings on every refueling to calculate distance efficiency.
              </p>
            </div>

            <div className="p-4 bg-purple-50/50 dark:bg-purple-950/20 rounded-xl border border-purple-200 dark:border-purple-900/40 space-y-2">
              <div className="text-xs font-bold text-purple-900 dark:text-purple-200 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-purple-600" />
                Anti-Siphon &amp; Evaporative Control
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                Mobile bowsers must carry calibrated dipsticks and daily totalizer logs. The allowable evaporative and handling tolerance is +/- 0.5% of ledger balance. Any unexplained negative variance &gt; 0.5% triggers formal security and audit review.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* INSPECT LOG MODAL */}
      {inspectLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-amber-50 dark:bg-amber-950/60 rounded-xl border border-amber-200 dark:border-amber-800">
                  <Fuel className="w-5 h-5 text-amber-600" />
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase text-amber-600">
                    Form OF/TNT/EQP/033 &bull; Fuel Issue Voucher
                  </div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    {inspectLog.voucherNumber} &bull; {inspectLog.equipmentCode}
                  </h3>
                </div>
              </div>
              <button
                onClick={() => setInspectLog(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">
                  Machine Asset
                </span>
                <span className="font-bold text-slate-900 dark:text-white block mt-0.5">
                  {inspectLog.equipmentName}
                </span>
              </div>
              <div className="p-3 bg-emerald-50/60 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-900">
                <span className="text-[10px] text-emerald-700 uppercase font-bold block">
                  Quantity Dispensed
                </span>
                <span className="font-bold font-mono text-emerald-900 dark:text-emerald-200 text-sm block mt-0.5">
                  {inspectLog.quantityLiters} Liters
                </span>
              </div>
              <div className="p-3 bg-amber-50/60 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-900">
                <span className="text-[10px] text-amber-700 uppercase font-bold block">
                  Total Cost (ETB)
                </span>
                <span className="font-bold font-mono text-amber-900 dark:text-amber-200 text-sm block mt-0.5">
                  {inspectLog.totalValueETB.toLocaleString()} ETB
                </span>
              </div>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Bowser Unit:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  {inspectLog.bowserCode}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Work Activity:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  {inspectLog.workActivity} ({inspectLog.siteLocation})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Flow Meter Before / After:</span>
                <span className="font-mono text-slate-800 dark:text-slate-200">
                  {inspectLog.meterBefore} L &rarr; {inspectLog.meterAfter} L
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Burn Rate Telemetry:</span>
                <span className="font-mono font-bold text-emerald-600">
                  {inspectLog.burnRatePerHour
                    ? `${inspectLog.burnRatePerHour} L/hr (Bench: ${inspectLog.benchmarkRate})`
                    : inspectLog.efficiencyKmPerL
                    ? `${inspectLog.efficiencyKmPerL} km/L`
                    : "Standard"}
                </span>
              </div>
            </div>

            {inspectLog.remarks && (
              <div className="p-3 bg-amber-50/60 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-900 text-xs text-amber-900 dark:text-amber-200">
                <span className="text-[10px] font-bold uppercase block mb-0.5">
                  Foreman Remarks &amp; Inspection Note:
                </span>
                {inspectLog.remarks}
              </div>
            )}

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200 dark:border-slate-800 text-[11px]">
              <div>
                <span className="text-slate-400 block text-[10px]">Machine Operator:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  {inspectLog.equipmentOperator}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Dispenser Tech:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  {inspectLog.dispenserOperator}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Plant Foreman:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  {inspectLog.verifiedBy || "Abebe Belay"}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setInspectLog(null)}
                className="px-4 py-2 text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

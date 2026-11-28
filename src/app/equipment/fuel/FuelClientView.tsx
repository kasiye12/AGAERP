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
} from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  EQUIPMENT_CATEGORIES,
  NewDispenseLogModal,
  NewFuelIntakeModal,
  NewDipstickReconciliationModal,
  RegisterBowserModal,
  OfficialFuelVoucherPrintModal,
  ViewFuelDispenseModal,
  EditFuelDispenseModal,
  DeleteFuelDispenseButton,
  ViewBowserModal,
  EditBowserModal,
  DeleteBowserButton,
} from "./FuelModals";

export function FuelClientView({
  initialBowsers,
  initialDispenseLogs,
  initialIntakes,
  initialReconciliations,
  projects,
  equipmentList,
}: {
  initialBowsers: any[];
  initialDispenseLogs: any[];
  initialIntakes: any[];
  initialReconciliations: any[];
  projects: any[];
  equipmentList: any[];
}) {
  const [activeTab, setActiveTab] = useState<
    "dispense" | "intakes" | "radar" | "dipsticks"
  >("dispense");

  // Filter states
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedBowserFilter, setSelectedBowserFilter] = useState("ALL");
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState("ALL");
  const [selectedAnomalyFilter, setSelectedAnomalyFilter] = useState("ALL");

  // Modal open states
  const [showDispenseModal, setShowDispenseModal] = useState(false);
  const [showIntakeModal, setShowIntakeModal] = useState(false);
  const [showDipstickModal, setShowDipstickModal] = useState(false);
  const [showRegisterBowserModal, setShowRegisterBowserModal] = useState(false);
  const [selectedPrintLog, setSelectedPrintLog] = useState<any | null>(null);

  // Compute Top KPIs
  const totalFuelInStock = useMemo(() => {
    return initialBowsers.reduce((acc, b) => acc + Number(b.currentFuelBalance), 0);
  }, [initialBowsers]);

  const totalFuelCapacity = useMemo(() => {
    return initialBowsers.reduce((acc, b) => acc + Number(b.capacityLiters), 0);
  }, [initialBowsers]);

  const stockPercentage = totalFuelCapacity > 0 ? (totalFuelInStock / totalFuelCapacity) * 100 : 0;

  const totalDispensedLiters = useMemo(() => {
    return initialDispenseLogs.reduce((acc, l) => acc + Number(l.quantityLiters), 0);
  }, [initialDispenseLogs]);

  const totalDispensedCost = useMemo(() => {
    return initialDispenseLogs.reduce((acc, l) => acc + Number(l.totalValueETB || 0), 0);
  }, [initialDispenseLogs]);

  const anomalyCount = useMemo(() => {
    return initialDispenseLogs.filter((l) => l.anomalyStatus === "HIGH_CONSUMPTION").length;
  }, [initialDispenseLogs]);

  // Filtered Dispense Logs
  const filteredLogs = useMemo(() => {
    return initialDispenseLogs.filter((log) => {
      const matchesSearch =
        log.voucherNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.equipmentCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.equipmentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.equipmentOperator.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.workActivity.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesBowser =
        selectedBowserFilter === "ALL" || log.bowserId === selectedBowserFilter;

      const matchesCategory =
        selectedCategoryFilter === "ALL" || log.equipmentCategory === selectedCategoryFilter;

      const matchesAnomaly =
        selectedAnomalyFilter === "ALL" ||
        (selectedAnomalyFilter === "HIGH" && log.anomalyStatus === "HIGH_CONSUMPTION") ||
        (selectedAnomalyFilter === "NORMAL" && log.anomalyStatus === "NORMAL");

      return matchesSearch && matchesBowser && matchesCategory && matchesAnomaly;
    });
  }, [initialDispenseLogs, searchTerm, selectedBowserFilter, selectedCategoryFilter, selectedAnomalyFilter]);

  // CSV Exporter
  const handleExportCSV = () => {
    const headers = [
      "Voucher Number",
      "Date",
      "Bowser Code",
      "Equipment Code",
      "Equipment Name",
      "Category",
      "Meter Before",
      "Meter After",
      "Liters Dispensed",
      "Burn Rate L/hr",
      "Efficiency km/L",
      "Total Cost ETB",
      "Operator",
      "Location",
      "Status",
    ];

    const rows = filteredLogs.map((l) => [
      l.voucherNumber,
      formatDeterministicDate(new Date(l.dispenseDate)),
      l.bowser?.bowserCode || "",
      l.equipmentCode,
      `"${l.equipmentName}"`,
      l.equipmentCategory,
      Number(l.meterBefore),
      Number(l.meterAfter),
      Number(l.quantityLiters),
      l.burnRatePerHour ? Number(l.burnRatePerHour) : "",
      l.efficiencyKmPerL ? Number(l.efficiencyKmPerL) : "",
      l.totalValueETB ? Number(l.totalValueETB) : "",
      `"${l.equipmentOperator}"`,
      `"${l.siteLocation}"`,
      l.anomalyStatus,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `aga_fuel_dispense_log_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* 1. EXECUTIVE COMMAND HEADER & KPIS */}
      <div className="bg-gradient-to-r from-slate-900 via-amber-950/40 to-slate-900 border border-slate-800 rounded-2xl p-6 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-96 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-amber-500/10 via-transparent to-transparent pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-gradient-to-br from-amber-500 to-orange-600 rounded-2xl shadow-lg shadow-amber-500/20 text-white">
              <Fuel className="w-8 h-8" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight">
                  Equipment Fuel Consumption & Tanker Bowsers Logistics
                </h1>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  ISO Form OF-033
                </span>
              </div>
              <p className="text-xs text-slate-400 font-amharic">
                የማሽነሪዎች የነዳጅ ፍጆታ፣ የተንቀሳቃሽ ቦቴዎች እና የዲፖዎች ቁጥጥር ማዕከል
              </p>
            </div>
          </div>

          {/* Action Bar */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setShowDispenseModal(true)}
              className="px-4 py-2 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-md shadow-amber-600/20 transition-all hover:scale-[1.02]"
            >
              <Plus className="w-4 h-4" /> Issue Fuel (Form OF-033)
            </button>
            <button
              onClick={() => setShowIntakeModal(true)}
              className="px-3.5 py-2 bg-emerald-600/90 hover:bg-emerald-600 text-white font-semibold rounded-xl text-xs flex items-center gap-1.5 transition-colors"
            >
              <Droplets className="w-4 h-4" /> Bulk Intake (GRV)
            </button>
            <button
              onClick={() => setShowDipstickModal(true)}
              className="px-3.5 py-2 bg-blue-600/90 hover:bg-blue-600 text-white font-semibold rounded-xl text-xs flex items-center gap-1.5 transition-colors"
            >
              <ShieldCheck className="w-4 h-4" /> Dipstick Audit
            </button>
            <button
              onClick={() => setShowRegisterBowserModal(true)}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs flex items-center gap-1.5 transition-colors"
            >
              <Truck className="w-4 h-4" /> + Bowser
            </button>
            <Link
              href="/finance/non-inventory?category=FUEL_LUBRICANT"
              className="px-3 py-2 bg-purple-600/90 hover:bg-purple-600 text-white font-semibold rounded-xl text-xs flex items-center gap-1.5 transition-colors shadow-xs"
              title="Request Fuel & Lubricant Payment Requisition (NIP-01)"
            >
              <CreditCard className="w-4 h-4" /> Request Fuel Payment (NIP)
            </Link>
            <Link
              href="/equipment/fuel/reports/of-025"
              className="px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors shadow-xs"
              title="Official Form OF/AGA/EAMD/025 - Fuel Logistics & Telemetry Audit Dossier"
            >
              <FileSpreadsheet className="w-4 h-4 text-slate-950" />
              OF-025 Fuel Dossier
            </Link>
          </div>
        </div>

        {/* 4 Summary KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 bg-slate-800/80 border border-slate-700/80 rounded-xl">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
              <span>Total Fuel in Storage</span>
              <Warehouse className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-2xl font-black font-mono text-white">
              {totalFuelInStock.toLocaleString()} <span className="text-sm font-normal text-slate-400">L</span>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <div className="flex-1 bg-slate-700 h-1.5 rounded-full overflow-hidden">
                <div
                  className="bg-amber-500 h-full rounded-full transition-all"
                  style={{ width: `${Math.min(stockPercentage, 100)}%` }}
                />
              </div>
              <span className="text-[10px] text-slate-400 font-mono">
                {stockPercentage.toFixed(1)}% Cap
              </span>
            </div>
          </div>

          <div className="p-4 bg-slate-800/80 border border-slate-700/80 rounded-xl">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
              <span>Total Dispensed</span>
              <Fuel className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-2xl font-black font-mono text-white">
              {totalDispensedLiters.toLocaleString()} <span className="text-sm font-normal text-slate-400">L</span>
            </div>
            <div className="text-[10px] text-slate-400 mt-1">
              Value: <strong className="text-slate-200">{totalDispensedCost.toLocaleString()} ETB</strong>
            </div>
          </div>

          <div className="p-4 bg-slate-800/80 border border-slate-700/80 rounded-xl">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
              <span>Active Bowsers & Tanks</span>
              <Truck className="w-4 h-4 text-blue-400" />
            </div>
            <div className="text-2xl font-black font-mono text-white">
              {initialBowsers.length} <span className="text-sm font-normal text-slate-400">Units</span>
            </div>
            <div className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
              <span>100% Operational Readiness</span>
            </div>
          </div>

          <div className="p-4 bg-slate-800/80 border border-slate-700/80 rounded-xl">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
              <span>High Burn Rate Alerts</span>
              <AlertTriangle className="w-4 h-4 text-red-400" />
            </div>
            <div className="text-2xl font-black font-mono text-red-400">
              {anomalyCount} <span className="text-sm font-normal text-slate-400">Flagged</span>
            </div>
            <div className="text-[10px] text-slate-400 mt-1">
              {anomalyCount > 0 ? "⚠️ Immediate mechanic review" : "✓ All within normal limits"}
            </div>
          </div>
        </div>
      </div>

      {/* 2. ACTIVE FUEL BOWSERS & STORAGE RESERVOIRS CARDS */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
            <Truck className="w-4 h-4 text-amber-600" />
            Active Fuel Bowsers & Static Depots
          </h2>
          <span className="text-xs text-slate-500 font-mono">
            {initialBowsers.length} registered units
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {initialBowsers.map((bowser) => {
            const balance = Number(bowser.currentFuelBalance);
            const capacity = Number(bowser.capacityLiters);
            const pct = capacity > 0 ? (balance / capacity) * 100 : 0;
            const isLow = pct < 25;

            return (
              <div
                key={bowser.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden"
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-xs px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200">
                        {bowser.bowserCode}
                      </span>
                      {bowser.plateNumber && (
                        <span className="text-[10px] font-mono text-slate-500">
                          {bowser.plateNumber}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-1 line-clamp-1">
                      {bowser.name}
                    </h3>
                    <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3 h-3 text-slate-400" />
                      {bowser.project?.name || "Corporate Fleet"}
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-1.5">
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                        isLow
                          ? "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300 border border-red-200"
                          : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200"
                      }`}
                    >
                      {isLow ? "Low Fuel" : "Ready"}
                    </span>
                    <div className="flex items-center gap-0.5">
                      <ViewBowserModal bowser={bowser} />
                      <EditBowserModal bowser={bowser} projects={projects} />
                      <DeleteBowserButton
                        bowserId={bowser.id}
                        bowserCode={bowser.bowserCode}
                        bowserName={bowser.name}
                      />
                    </div>
                  </div>
                </div>

                {/* Level Gauge Progress */}
                <div className="space-y-1.5 my-3">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500 font-medium">Fuel Level:</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {balance.toLocaleString()} / {capacity.toLocaleString()} L ({pct.toFixed(0)}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        isLow ? "bg-red-500" : pct < 50 ? "bg-amber-500" : "bg-emerald-500"
                      }`}
                      style={{ width: `${Math.min(pct, 100)}%` }}
                    />
                  </div>
                </div>

                {/* Driver / Dispenser info */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1 text-slate-500">
                      <User className="w-3 h-3" /> Driver / Custodian:
                    </span>
                    <span className="font-medium text-slate-800 dark:text-slate-200 truncate max-w-[140px]">
                      {bowser.assignedDriver || "Unassigned"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between font-mono">
                    <span className="flex items-center gap-1 text-slate-500">
                      <Gauge className="w-3 h-3" /> Totalizer:
                    </span>
                    <span>{Number(bowser.meterCurrentTotalizer).toLocaleString()} L</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. OPERATIONAL DESKS TABS & NAVIGATION */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
        {/* Navigation Tabs Header */}
        <div className="flex flex-wrap items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 pt-3 bg-slate-50/50 dark:bg-slate-900/50 gap-3">
          <div className="flex items-center gap-2 overflow-x-auto">
            <button
              onClick={() => setActiveTab("dispense")}
              className={`px-4 py-2.5 text-xs font-bold border-b-2 flex items-center gap-2 transition-all whitespace-nowrap ${
                activeTab === "dispense"
                  ? "border-amber-600 text-amber-600 dark:text-amber-400 bg-white dark:bg-slate-900"
                  : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
              }`}
            >
              <Fuel className="w-4 h-4" /> Daily Dispense Register (Form OF-033)
              <span className="ml-1 px-1.5 py-0.2 bg-slate-200 dark:bg-slate-800 rounded-full text-[10px]">
                {initialDispenseLogs.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab("intakes")}
              className={`px-4 py-2.5 text-xs font-bold border-b-2 flex items-center gap-2 transition-all whitespace-nowrap ${
                activeTab === "intakes"
                  ? "border-emerald-600 text-emerald-600 dark:text-emerald-400 bg-white dark:bg-slate-900"
                  : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
              }`}
            >
              <Droplets className="w-4 h-4" /> Bulk Fuel Intakes (GRV)
              <span className="ml-1 px-1.5 py-0.2 bg-slate-200 dark:bg-slate-800 rounded-full text-[10px]">
                {initialIntakes.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab("radar")}
              className={`px-4 py-2.5 text-xs font-bold border-b-2 flex items-center gap-2 transition-all whitespace-nowrap ${
                activeTab === "radar"
                  ? "border-orange-600 text-orange-600 dark:text-orange-400 bg-white dark:bg-slate-900"
                  : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
              }`}
            >
              <Activity className="w-4 h-4" /> Burn Rate & Anomaly Radar
              {anomalyCount > 0 && (
                <span className="ml-1 px-1.5 py-0.2 bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300 rounded-full text-[10px] font-bold">
                  {anomalyCount} Alerts
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab("dipsticks")}
              className={`px-4 py-2.5 text-xs font-bold border-b-2 flex items-center gap-2 transition-all whitespace-nowrap ${
                activeTab === "dipsticks"
                  ? "border-blue-600 text-blue-600 dark:text-blue-400 bg-white dark:bg-slate-900"
                  : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
              }`}
            >
              <ShieldCheck className="w-4 h-4" /> Dipstick Audits & Reconciliations
              <span className="ml-1 px-1.5 py-0.2 bg-slate-200 dark:bg-slate-800 rounded-full text-[10px]">
                {initialReconciliations.length}
              </span>
            </button>
          </div>

          <button
            onClick={handleExportCSV}
            className="mb-2 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
        </div>

        {/* ========================================== */}
        {/* DESK 1: DAILY DISPENSE REGISTER (OF-033) */}
        {/* ========================================== */}
        {activeTab === "dispense" && (
          <div className="p-6 space-y-4">
            {/* Filter controls */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search voucher, equipment, operator..."
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs"
                />
              </div>

              <div>
                <select
                  value={selectedBowserFilter}
                  onChange={(e) => setSelectedBowserFilter(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-medium"
                >
                  <option value="ALL">All Fuel Bowsers</option>
                  {initialBowsers.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.bowserCode} - {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <select
                  value={selectedCategoryFilter}
                  onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-medium"
                >
                  <option value="ALL">All Categories</option>
                  {Object.entries(EQUIPMENT_CATEGORIES).map(([key, val]) => (
                    <option key={key} value={key}>
                      {val.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <select
                  value={selectedAnomalyFilter}
                  onChange={(e) => setSelectedAnomalyFilter(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-medium"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="NORMAL">Normal Efficiency</option>
                  <option value="HIGH">⚠️ High Consumption Flagged</option>
                </select>
              </div>
            </div>

            {/* Table */}
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="p-3">Voucher No</th>
                    <th className="p-3">Date</th>
                    <th className="p-3">Bowser</th>
                    <th className="p-3">Equipment / Vehicle</th>
                    <th className="p-3">Meter Flow (L)</th>
                    <th className="p-3 text-center">Dispensed</th>
                    <th className="p-3 text-center">Burn Rate (L/hr)</th>
                    <th className="p-3 text-right">Cost (ETB)</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredLogs.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="p-8 text-center text-slate-400">
                        No fuel dispense logs found matching your filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredLogs.map((log) => {
                      const isHigh = log.anomalyStatus === "HIGH_CONSUMPTION";
                      return (
                        <tr
                          key={log.id}
                          className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <td className="p-3 font-mono font-bold text-amber-700 dark:text-amber-400">
                            {log.voucherNumber}
                          </td>
                          <td className="p-3 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                            {formatDeterministicDate(new Date(log.dispenseDate))}
                          </td>
                          <td className="p-3 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                            {log.bowser?.bowserCode}
                          </td>
                          <td className="p-3">
                            <div className="font-bold text-slate-900 dark:text-white">
                              {log.equipmentCode}
                            </div>
                            <div className="text-[10px] text-slate-500 line-clamp-1">
                              {log.equipmentName}
                            </div>
                          </td>
                          <td className="p-3 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                            {Number(log.meterBefore).toLocaleString()} → {Number(log.meterAfter).toLocaleString()}
                          </td>
                          <td className="p-3 text-center font-mono font-bold text-slate-900 dark:text-white">
                            {Number(log.quantityLiters).toLocaleString()} L
                          </td>
                          <td className="p-3 text-center font-mono font-bold">
                            {log.burnRatePerHour ? (
                              <span
                                className={
                                  isHigh
                                    ? "text-red-600 dark:text-red-400"
                                    : "text-emerald-600 dark:text-emerald-400"
                                }
                              >
                                {Number(log.burnRatePerHour).toFixed(1)} L/hr
                              </span>
                            ) : log.efficiencyKmPerL ? (
                              <span className="text-slate-700 dark:text-slate-300">
                                {Number(log.efficiencyKmPerL).toFixed(1)} km/L
                              </span>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                          <td className="p-3 text-right font-mono font-semibold text-slate-800 dark:text-slate-200">
                            {Number(log.totalValueETB || 0).toLocaleString()}
                          </td>
                          <td className="p-3">
                            <span
                              className={`text-[9.5px] font-bold uppercase px-2 py-0.5 rounded-full ${
                                isHigh
                                  ? "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300 border border-red-200"
                                  : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200"
                              }`}
                            >
                              {isHigh ? "High Rate" : "Normal"}
                            </span>
                          </td>
                          <td className="p-3 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <ViewFuelDispenseModal log={log} />
                              <EditFuelDispenseModal log={log} />
                              <DeleteFuelDispenseButton
                                logId={log.id}
                                voucherNumber={log.voucherNumber}
                                equipmentName={log.equipmentName}
                                quantityLiters={Number(log.quantityLiters)}
                              />
                              <button
                                onClick={() => setSelectedPrintLog(log)}
                                className="px-2 py-1 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-800 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 shadow-sm transition-colors"
                                title="Print Form OF-033 Voucher"
                              >
                                <Printer className="w-3 h-3" /> Form OF-033
                              </button>
                            </div>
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

        {/* ========================================== */}
        {/* DESK 2: BULK FUEL INTAKES (GRV) */}
        {/* ========================================== */}
        {activeTab === "intakes" && (
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Bulk Petroleum Inflows & Store Replenishment Ledger
                </h3>
                <p className="text-xs text-slate-500 font-amharic">
                  የጅምላ ናፍጣ ግዢና የዲፖ ገቢ መዝገብ (ሞዴል 22 / GRV)
                </p>
              </div>
              <button
                onClick={() => setShowIntakeModal(true)}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1"
              >
                <Plus className="w-4 h-4" /> Record New Inflow
              </button>
            </div>

            <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="p-3">Intake Number</th>
                    <th className="p-3">Date</th>
                    <th className="p-3">Receiving Bowser / Tank</th>
                    <th className="p-3">Supplier Name</th>
                    <th className="p-3">Waybill / Delivery Note</th>
                    <th className="p-3 text-center">Delivered Liters</th>
                    <th className="p-3 text-right">Unit Price (ETB)</th>
                    <th className="p-3 text-right">Total Cost (ETB)</th>
                    <th className="p-3 text-center">Quality Check</th>
                    <th className="p-3">Received By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {initialIntakes.map((intake) => (
                    <tr
                      key={intake.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="p-3 font-mono font-bold text-emerald-700 dark:text-emerald-400">
                        {intake.intakeNumber}
                      </td>
                      <td className="p-3 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {formatDeterministicDate(new Date(intake.intakeDate))}
                      </td>
                      <td className="p-3 font-mono text-[11px] font-semibold text-slate-800 dark:text-slate-200">
                        {intake.bowser?.bowserCode}
                      </td>
                      <td className="p-3 font-bold text-slate-900 dark:text-white">
                        {intake.supplierName}
                      </td>
                      <td className="p-3 font-mono text-slate-600 dark:text-slate-400">
                        {intake.deliveryNoteNumber}
                      </td>
                      <td className="p-3 text-center font-mono font-black text-slate-900 dark:text-white">
                        {Number(intake.quantityLiters).toLocaleString()} L
                      </td>
                      <td className="p-3 text-right font-mono text-slate-700 dark:text-slate-300">
                        {Number(intake.unitPriceETB).toFixed(2)}
                      </td>
                      <td className="p-3 text-right font-mono font-black text-emerald-800 dark:text-emerald-300">
                        {Number(intake.totalCostETB).toLocaleString()} ETB
                      </td>
                      <td className="p-3 text-center">
                        <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full border border-emerald-200">
                          ✓ Density {intake.densityCheck ? Number(intake.densityCheck).toFixed(4) : "0.835"}
                        </span>
                      </td>
                      <td className="p-3 text-slate-600 dark:text-slate-400 truncate max-w-[150px]">
                        {intake.receivedBy}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ========================================== */}
        {/* DESK 3: BURN RATE & ANOMALY RADAR */}
        {/* ========================================== */}
        {activeTab === "radar" && (
          <div className="p-6 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Machinery Efficiency & Anti-Pilferage Anomaly Radar
                </h3>
                <p className="text-xs text-slate-500 font-amharic">
                  የማሽነሪዎች የናፍጣ ፍጆታ ቅልጥፍና እና የብክነት / ስርቆት መከላከያ ራዳር
                </p>
              </div>
            </div>

            {/* Benchmark Reference Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {Object.entries(EQUIPMENT_CATEGORIES).map(([key, meta]) => (
                <div
                  key={key}
                  className="p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl space-y-1"
                >
                  <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    {meta.amharic}
                  </div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {meta.label}
                  </div>
                  <div className="text-xs font-mono font-black text-amber-700 dark:text-amber-400">
                    Standard: {meta.benchmark} {meta.unit}
                  </div>
                </div>
              ))}
            </div>

            {/* Anomaly Stream Cards */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-500" />
                Active Anomaly Flagged Work Orders
              </h4>

              {initialDispenseLogs.filter((l) => l.anomalyStatus === "HIGH_CONSUMPTION").length ===
              0 ? (
                <div className="p-6 bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800 rounded-xl text-center text-xs text-emerald-800 dark:text-emerald-300">
                  ✓ Excellent condition! Zero machinery units currently exceeding 20% consumption benchmarks.
                </div>
              ) : (
                initialDispenseLogs
                  .filter((l) => l.anomalyStatus === "HIGH_CONSUMPTION")
                  .map((log) => {
                    const meta = EQUIPMENT_CATEGORIES[log.equipmentCategory];
                    const excessPct =
                      meta && log.burnRatePerHour
                        ? (((Number(log.burnRatePerHour) - meta.benchmark) / meta.benchmark) * 100).toFixed(0)
                        : "50";

                    return (
                      <div
                        key={log.id}
                        className="p-4 bg-red-50/60 dark:bg-red-950/20 border-2 border-red-200 dark:border-red-800 rounded-xl space-y-3"
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-xs text-red-800 dark:text-red-300">
                                {log.voucherNumber}
                              </span>
                              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-red-200 dark:bg-red-900 text-red-900 dark:text-red-100">
                                +{excessPct}% OVER BENCHMARK
                              </span>
                            </div>
                            <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                              {log.equipmentCode} — {log.equipmentName}
                            </h4>
                            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                              Location: {log.siteLocation} | Operator: {log.equipmentOperator}
                            </p>
                          </div>

                          <div className="text-right">
                            <div className="text-xl font-mono font-black text-red-700 dark:text-red-400">
                              {Number(log.burnRatePerHour).toFixed(1)} L/hr
                            </div>
                            <div className="text-[11px] text-slate-500">
                              Standard: {meta?.benchmark || 22} L/hr
                            </div>
                          </div>
                        </div>

                        <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-red-100 dark:border-red-900 text-xs text-slate-700 dark:text-slate-300">
                          <strong>Foreman Inspection Diagnosis:</strong>{" "}
                          {log.remarks ||
                            "High fuel combustion flagged. Immediate physical inspection of injectors, turbocharger boost pressure, and fuel tank cap seals required."}
                        </div>
                      </div>
                    );
                  })
              )}
            </div>
          </div>
        )}

        {/* ========================================== */}
        {/* DESK 4: DIPSTICK AUDITS & RECONCILIATIONS */}
        {/* ========================================== */}
        {activeTab === "dipsticks" && (
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  End-of-Shift Bowser Dipstick Audits & Loss Prevention
                </h3>
                <p className="text-xs text-slate-500 font-amharic">
                  የፈሳሽ ናፍጣ መጠን መለኪያ (ዲፕስቲክ) እና የቆጣሪ ማመሳከሪያ መዝገብ
                </p>
              </div>
              <button
                onClick={() => setShowDipstickModal(true)}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1"
              >
                <Plus className="w-4 h-4" /> Record Dipstick Audit
              </button>
            </div>

            <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="p-3">Audit Code</th>
                    <th className="p-3">Date & Shift</th>
                    <th className="p-3">Bowser Code</th>
                    <th className="p-3 text-right">Dipstick Height</th>
                    <th className="p-3 text-right">Physical Liters</th>
                    <th className="p-3 text-right">Expected Ledger</th>
                    <th className="p-3 text-right">Variance (L / %)</th>
                    <th className="p-3 text-center">Audit Verdict</th>
                    <th className="p-3">Inspector Name</th>
                    <th className="p-3">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {initialReconciliations.map((rec) => {
                    const isAcceptable = rec.auditVerdict === "ACCEPTABLE_TOLERANCE";
                    return (
                      <tr
                        key={rec.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="p-3 font-mono font-bold text-blue-700 dark:text-blue-400">
                          {rec.auditCode}
                        </td>
                        <td className="p-3 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                          {formatDeterministicDate(new Date(rec.auditDate))} ({rec.shiftType})
                        </td>
                        <td className="p-3 font-mono text-slate-800 dark:text-slate-200 font-bold">
                          {rec.bowser?.bowserCode}
                        </td>
                        <td className="p-3 text-right font-mono text-slate-600 dark:text-slate-400">
                          {Number(rec.dipstickHeightCm).toFixed(1)} cm
                        </td>
                        <td className="p-3 text-right font-mono font-black text-slate-900 dark:text-white">
                          {Number(rec.dipstickLiters).toLocaleString()} L
                        </td>
                        <td className="p-3 text-right font-mono text-slate-600 dark:text-slate-400">
                          {Number(rec.ledgerExpectedBalance).toLocaleString()} L
                        </td>
                        <td className="p-3 text-right font-mono font-bold">
                          <span
                            className={
                              Number(rec.varianceLiters) >= 0
                                ? "text-slate-800 dark:text-slate-200"
                                : "text-amber-700 dark:text-amber-400"
                            }
                          >
                            {Number(rec.varianceLiters) > 0 ? `+` : ""}
                            {Number(rec.varianceLiters).toFixed(1)} L (
                            {Number(rec.variancePercentage).toFixed(2)}%)
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          <span
                            className={`text-[9.5px] font-bold uppercase px-2 py-0.5 rounded-full ${
                              isAcceptable
                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200"
                                : "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300 border border-red-200"
                            }`}
                          >
                            {isAcceptable ? "Within Tolerance" : "Investigation"}
                          </span>
                        </td>
                        <td className="p-3 text-slate-700 dark:text-slate-300 font-medium truncate max-w-[140px]">
                          {rec.inspectorName}
                        </td>
                        <td className="p-3 text-slate-500 line-clamp-1 max-w-[200px]">
                          {rec.notes || "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* MODALS */}
      <NewDispenseLogModal
        isOpen={showDispenseModal}
        onClose={() => setShowDispenseModal(false)}
        bowsers={initialBowsers}
        equipmentList={equipmentList}
      />

      <NewFuelIntakeModal
        isOpen={showIntakeModal}
        onClose={() => setShowIntakeModal(false)}
        bowsers={initialBowsers}
      />

      <NewDipstickReconciliationModal
        isOpen={showDipstickModal}
        onClose={() => setShowDipstickModal(false)}
        bowsers={initialBowsers}
      />

      <RegisterBowserModal
        isOpen={showRegisterBowserModal}
        onClose={() => setShowRegisterBowserModal(false)}
        projects={projects}
      />

      <OfficialFuelVoucherPrintModal
        isOpen={!!selectedPrintLog}
        onClose={() => setSelectedPrintLog(null)}
        log={selectedPrintLog}
      />
    </div>
  );
}

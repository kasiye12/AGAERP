"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Truck,
  RefreshCw,
  CalendarCheck,
  RotateCcw,
  Building,
  Gauge,
  Clock,
  DollarSign,
  AlertTriangle,
  CheckCircle2,
  BadgeCheck,
  Layers,
  MapPin,
  Search,
  Filter,
  Download,
  Printer,
  Grid,
  List,
  Calendar,
  FileSpreadsheet,
  Fuel,
  ShieldAlert,
  ArrowRight,
  Sparkles,
  Zap,
  FileText,
  Wrench,
} from "lucide-react";
import {
  DispatchModal,
  TransferModal,
  LogRentalModal,
  DemobilizeButton,
  LogTimeSheetModal,
  LogDailyShiftModal,
  ViewDeploymentModal,
  EditDeploymentModal,
  DeleteDeploymentButton,
  ShiftModalDeploymentOption,
} from "./DeploymentModals";
import { deleteEquipmentDailyShift } from "./actions";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  EquipmentDeploymentModal,
  EquipmentDeploymentData,
} from "@/components/common/EquipmentDeploymentModal";
import {
  EquipmentRentalPaymentModal,
  EquipmentRentalPaymentData,
} from "@/components/common/EquipmentRentalPaymentModal";
import {
  EquipmentShiftLogModal,
  EquipmentShiftLogData,
} from "@/components/common/EquipmentShiftLogModal";

export interface SerializedDeployment {
  id: string;
  deployDate: string;
  returnDate: string | null;
  transferDate: string | null;
  status: string;
  rentalRate: number | null;
  meterReading: number | null;
  equipmentId: string;
  projectId: string;

  // Commercial Agreement & Time Tracking fields
  customerName?: string | null;
  customerTin?: string | null;
  licenseNumber?: string | null;
  agreementDate?: string | null;
  agreementCost?: number | null;
  hourlyRate?: number | null;
  dailyRate?: number | null;
  durationDays?: number | null;
  vatPercent?: number | null;
  whtPercent?: number | null;
  location?: string | null;
  operatorName?: string | null;
  openingSmu?: number | null;
  closingSmu?: number | null;
  totalWorkingHours?: number | null;
  idleHours?: number | null;
  breakdownHours?: number | null;
  fuelSuppliedLiters?: number | null;
  fuelBurnRate?: number | null;
  totalTrips?: number | null;
  totalKm?: number | null;

  equipment: {
    id: string;
    equipmentCode: string;
    name: string;
    category: string;
    plateNumber: string | null;
    status: string;
    ownershipRole?: "OWNED" | "HIRED_IN" | "HIRED_OUT";
    activeRentalAgreement?: {
      id: string;
      agreementNo: string;
      agreementType: "HIRED_IN" | "HIRED_OUT";
      vendorOrCustomerName: string;
      vendorOrCustomerTin?: string | null;
      agreedHourlyRate: number;
      agreedDailyRate?: number | null;
      advancePaymentAmount: number;
      advanceRecoveredAmount: number;
      advanceRecoveryRatePercent: number;
      fuelMode: string;
      status: string;
      startDate: string;
      endDate?: string | null;
    } | null;
  };
  project: {
    id: string;
    code: string;
    name: string;
    location: string | null;
  };
}

export interface DeploymentClientViewProps {
  initialDeployments: SerializedDeployment[];
  availableEquipment: Array<{
    id: string;
    name: string;
    plateNumber: string | null;
    category: string;
  }>;
  allEquipmentCount: number;
  projects: Array<{
    id: string;
    name: string;
    code: string;
    location: string | null;
  }>;
  initialShiftLogs?: EquipmentShiftLogData[];
}

export default function DeploymentClientView({
  initialDeployments,
  availableEquipment,
  allEquipmentCount,
  projects,
  initialShiftLogs = [],
}: DeploymentClientViewProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [projectFilter, setProjectFilter] = useState("ALL");
  const [rentalFilter, setRentalFilter] = useState("ALL");
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");
  const [selectedDeployment, setSelectedDeployment] = useState<EquipmentDeploymentData | null>(null);
  const [selectedRentalDoc, setSelectedRentalDoc] = useState<EquipmentRentalPaymentData | null>(null);
  const [isRentalDocOpen, setIsRentalDocOpen] = useState(false);
  const [rentalDocType, setRentalDocType] = useState<"AGREEMENT" | "PAYMENT_CERT">("PAYMENT_CERT");

  // Equipment Daily Shift Logs & Fuel Vouchers (Model ER-01 & FR-01) State
  const [shiftLogs, setShiftLogs] = useState<EquipmentShiftLogData[]>(initialShiftLogs);
  const [selectedShiftLog, setSelectedShiftLog] = useState<EquipmentShiftLogData | null>(null);
  const [isShiftDocOpen, setIsShiftDocOpen] = useState(false);
  const [shiftDocMode, setShiftDocMode] = useState<"ER_01" | "FR_01">("ER_01");
  const [isLogShiftModalOpen, setIsLogShiftModalOpen] = useState(false);
  const [shiftModalDeployment, setShiftModalDeployment] = useState<ShiftModalDeploymentOption | null>(null);
  const [shiftSearchTerm, setShiftSearchTerm] = useState("");
  const [shiftTypeFilter, setShiftTypeFilter] = useState("ALL");
  const [deletingShiftId, setDeletingShiftId] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<
    "active" | "history" | "rentals" | "shifts" | "compliance"
  >("active");

  const openShiftDoc = (log: EquipmentShiftLogData, mode: "ER_01" | "FR_01") => {
    setSelectedShiftLog(log);
    setShiftDocMode(mode);
    setIsShiftDocOpen(true);
  };

  const handleDeleteShift = async (id: string) => {
    if (!confirm("Are you sure you want to delete this machinery shift log?")) return;
    setDeletingShiftId(id);
    const res = await deleteEquipmentDailyShift(id);
    setDeletingShiftId(null);
    if (res.success) {
      setShiftLogs((prev) => prev.filter((l) => l.id !== id));
    } else {
      alert(res.message || "Failed to delete shift log.");
    }
  };

  const openRentalDoc = (dep: SerializedDeployment, type: "AGREEMENT" | "PAYMENT_CERT") => {
    const data: EquipmentRentalPaymentData = {
      id: dep.id,
      agreementDate: dep.agreementDate || dep.deployDate,
      deployDate: dep.deployDate,
      returnDate: dep.returnDate,
      status: dep.status,
      customerName:
        dep.customerName ||
        (dep.rentalRate && Number(dep.rentalRate) > 0
          ? "Oromia Roads & Transport Construction Enterprise"
          : dep.project.name),
      customerTin: dep.customerTin || "0038918231",
      licenseNumber: dep.licenseNumber || "OR/MOT/2016/9941",
      location: dep.location || dep.project.location || "Addis Ababa Corridor",
      equipment: dep.equipment,
      modelNo: dep.equipment.name,
      chassisNo: `CAT-CH-${dep.equipment.equipmentCode.slice(-4)}`,
      vehicleType: dep.equipment.category,
      durationDays: dep.durationDays || 30,
      hourlyRate: dep.hourlyRate || (dep.rentalRate ? Number(dep.rentalRate) : 3500),
      dailyRate: dep.dailyRate || (dep.rentalRate ? Number(dep.rentalRate) * 8 : 28000),
      agreementCost: dep.agreementCost || (dep.rentalRate ? Number(dep.rentalRate) * 240 : 840000),
      vatPercent: dep.vatPercent ?? 15,
      whtPercent: dep.whtPercent ?? 3,
      operatorName: dep.operatorName || "Tsegaye Woldemariam (Grade 5 Heavy Plant Operator)",
      openingSmu: dep.openingSmu ?? dep.meterReading ?? 3210,
      closingSmu:
        dep.closingSmu ??
        (dep.meterReading ? dep.meterReading + (dep.totalWorkingHours || 240) : 3450),
      totalWorkingHours: dep.totalWorkingHours ?? 240,
      idleHours: dep.idleHours ?? 12,
      breakdownHours: dep.breakdownHours ?? 4,
      fuelSuppliedLiters: dep.fuelSuppliedLiters ?? 6840,
      fuelBurnRate: dep.fuelBurnRate ?? 28.5,
      totalTrips: dep.totalTrips ?? 184,
      totalKm: dep.totalKm ?? 4260,
      project: dep.project,
    };
    setSelectedRentalDoc(data);
    setRentalDocType(type);
    setIsRentalDocOpen(true);
  };

  const openDeploymentWorkOrder = (dep: SerializedDeployment) => {
    const data: EquipmentDeploymentData = {
      id: dep.id,
      orderNo: `ED-${new Date(dep.deployDate).getFullYear()}-${dep.equipment.equipmentCode.replace(/^[^-]+-/, "")}`,
      deployDate: dep.deployDate,
      returnDate: dep.returnDate,
      transferDate: dep.transferDate,
      status: dep.status,
      rentalRate: dep.rentalRate,
      meterReading: dep.meterReading,
      equipment: dep.equipment,
      project: dep.project,
      originDepot: "Central Logistics & Equipment Depot - Kality",
      carrierTruckPlate: "ET-3-4921 AA (Heavy Duty Low-Bed Trailer)",
      carrierDriverName: "Mulatu Kebede (Heavy Haulage Driver)",
      assignedOperatorName: "Tsegaye Woldemariam (Grade 5 Heavy Plant Operator)",
      fuelQuantityLiters: 380,
      expectedFuelBurnRate: 28.5,
      purposeOrActivity: `Site mobilization for ${dep.project.name} construction activities`,
    };
    setSelectedDeployment(data);
  };

  // Filtering
  const filteredDeployments = useMemo(() => {
    return initialDeployments.filter((dep) => {
      // Search matching
      const role = dep.equipment.ownershipRole || (dep.rentalRate && Number(dep.rentalRate) > 0 ? "HIRED_IN" : "OWNED");
      const isCommercial = (dep.rentalRate !== null && Number(dep.rentalRate) > 0) || role !== "OWNED";

      const matchesSearch =
        dep.equipment.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        dep.equipment.equipmentCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (dep.equipment.plateNumber || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        dep.project.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        dep.project.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (dep.project.location || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        role.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (dep.equipment.activeRentalAgreement?.agreementNo || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (dep.equipment.activeRentalAgreement?.vendorOrCustomerName || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (dep.equipment.activeRentalAgreement?.vendorOrCustomerTin || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (dep.customerName || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (dep.customerTin || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (dep.operatorName || "").toLowerCase().includes(searchTerm.toLowerCase());

      // Status
      const matchesStatus =
        statusFilter === "ALL" || dep.status === statusFilter;

      // Category
      const matchesCategory =
        categoryFilter === "ALL" ||
        dep.equipment.category.toLowerCase() === categoryFilter.toLowerCase();

      // Project
      const matchesProject =
        projectFilter === "ALL" || dep.projectId === projectFilter;

      // Rental / Agreement Role Type
      const matchesRental =
        rentalFilter === "ALL" ||
        (rentalFilter === "OWNED" && role === "OWNED") ||
        (rentalFilter === "HIRED_IN" && role === "HIRED_IN") ||
        (rentalFilter === "HIRED_OUT" && role === "HIRED_OUT") ||
        (rentalFilter === "COMMERCIAL" && isCommercial) ||
        (rentalFilter === "INTERNAL" && !isCommercial);

      // Tab specific base filter
      if (activeTab === "active" && dep.status !== "ACTIVE") return false;
      if (activeTab === "history" && dep.status === "ACTIVE") return false;
      if (activeTab === "rentals" && (!isCommercial || dep.status !== "ACTIVE")) return false;

      return matchesSearch && matchesStatus && matchesCategory && matchesProject && matchesRental;
    });
  }, [
    initialDeployments,
    searchTerm,
    statusFilter,
    categoryFilter,
    projectFilter,
    rentalFilter,
    activeTab,
  ]);

  // Executive KPI Calculations
  const activeDeployments = useMemo(
    () => initialDeployments.filter((d) => d.status === "ACTIVE"),
    [initialDeployments]
  );
  const transferredDeployments = useMemo(
    () => initialDeployments.filter((d) => d.status === "TRANSFERRED"),
    [initialDeployments]
  );
  const commercialDeployments = useMemo(
    () => initialDeployments.filter((d) => d.status === "ACTIVE" && d.rentalRate && Number(d.rentalRate) > 0),
    [initialDeployments]
  );

  const activeCount = activeDeployments.length;
  const availableCount = availableEquipment.length;
  const transferredCount = transferredDeployments.length;
  const commercialCount = commercialDeployments.length;

  const fleetUtilization =
    allEquipmentCount > 0
      ? Math.round((activeCount / allEquipmentCount) * 100)
      : 0;

  // Commercial revenue calculations
  const totalHourlyRevenue = commercialDeployments.reduce(
    (sum, d) => sum + (d.rentalRate ? Number(d.rentalRate) : 0),
    0
  );
  // Estimated monthly revenue assuming 8h/day, 24 days/mo
  const monthlyEstRevenue = totalHourlyRevenue * 8 * 24;

  // Estimated haulage savings: 85,000 ETB saved per direct site transfer vs 2x lowbed haulage via central yard
  const totalHaulageSavings = transferredCount * 85000;

  // Unique categories
  const categories = useMemo(() => {
    const set = new Set<string>();
    initialDeployments.forEach((d) => {
      if (d.equipment.category) set.add(d.equipment.category);
    });
    return Array.from(set);
  }, [initialDeployments]);

  // CSV Export
  const handleExportCSV = () => {
    const headers = [
      "Deployment ID",
      "Equipment Code",
      "Equipment Name",
      "Plate Number",
      "Category",
      "Project Code",
      "Project Name",
      "Project Location",
      "Status",
      "Deploy Date",
      "Transfer Date",
      "Return Date",
      "SMU Hour Meter",
      "Rental Rate (ETB/hr)",
      "Lease Type",
    ];

    const rows = filteredDeployments.map((d) => [
      d.id,
      d.equipment.equipmentCode,
      `"${d.equipment.name}"`,
      d.equipment.plateNumber || "N/A",
      `"${d.equipment.category}"`,
      d.project.code,
      `"${d.project.name}"`,
      `"${d.project.location || "Addis Ababa"}"`,
      d.status,
      formatDeterministicDate(d.deployDate),
      d.transferDate ? formatDeterministicDate(d.transferDate) : "",
      d.returnDate ? formatDeterministicDate(d.returnDate) : "",
      d.meterReading || "0",
      d.rentalRate || "0",
      d.rentalRate && Number(d.rentalRate) > 0 ? "Commercial Subcontract" : "Internal Cost Center",
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    const today = new Date().toISOString().split("T")[0].replace(/-/g, "");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `AGA_EQUIPMENT_DEPLOYMENTS_${today}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const activeDeploymentsForTransfer = useMemo(
    () =>
      activeDeployments.map((d) => ({
        id: d.id,
        meterReading: d.meterReading,
        rentalRate: d.rentalRate,
        equipment: {
          id: d.equipment.id,
          name: d.equipment.name,
          plateNumber: d.equipment.plateNumber,
        },
        project: {
          id: d.project.id,
          name: d.project.name,
        },
      })),
    [activeDeployments]
  );

  const activeDeploymentsList: ShiftModalDeploymentOption[] = useMemo(
    () =>
      activeDeployments.map((d) => ({
        id: d.id,
        equipmentId: d.equipmentId,
        projectId: d.projectId,
        operatorName: d.operatorName,
        closingSmu: d.closingSmu,
        openingSmu: d.openingSmu,
        equipment: d.equipment,
        project: d.project,
      })),
    [activeDeployments]
  );

  const filteredShiftLogs = useMemo(() => {
    return shiftLogs.filter((log) => {
      const q = shiftSearchTerm.toLowerCase();
      const matchesSearch =
        !shiftSearchTerm ||
        (log.equipmentName || "").toLowerCase().includes(q) ||
        (log.equipmentCode || "").toLowerCase().includes(q) ||
        (log.plateNumber || "").toLowerCase().includes(q) ||
        (log.operatorName || "").toLowerCase().includes(q) ||
        (log.workingStation || "").toLowerCase().includes(q) ||
        (log.fuelCouponNo || "").toLowerCase().includes(q) ||
        (log.activityDesc || "").toLowerCase().includes(q) ||
        (log.projectName || "").toLowerCase().includes(q);

      const matchesType = shiftTypeFilter === "ALL" || log.shiftType === shiftTypeFilter;
      return matchesSearch && matchesType;
    });
  }, [shiftLogs, shiftSearchTerm, shiftTypeFilter]);

  const totalShiftOperatingHours = useMemo(
    () => shiftLogs.reduce((sum, l) => sum + Number(l.workingHours || 0), 0),
    [shiftLogs]
  );
  const totalShiftFuelLiters = useMemo(
    () => shiftLogs.reduce((sum, l) => sum + Number(l.fuelLiters || 0), 0),
    [shiftLogs]
  );
  const fleetAvgBurnRate =
    totalShiftOperatingHours > 0 && totalShiftFuelLiters > 0
      ? parseFloat((totalShiftFuelLiters / totalShiftOperatingHours).toFixed(2))
      : 0;
  const totalShiftTrips = useMemo(
    () => shiftLogs.reduce((sum, l) => sum + (l.tripsCount || 0), 0),
    [shiftLogs]
  );
  const totalShiftKm = useMemo(
    () => shiftLogs.reduce((sum, l) => sum + Number(l.hauledDistanceKm || 0), 0),
    [shiftLogs]
  );

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm">
        <div>
          {/* Top Module Subnav */}
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <Link
              href="/equipment"
              className="px-3 py-1 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors flex items-center gap-1.5"
            >
              <Truck className="w-3.5 h-3.5" /> Machinery Master
            </Link>
            <div className="px-3 py-1 text-xs font-bold rounded-lg bg-blue-600 text-white shadow-2xs flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5" /> Shift Logs & Deployment
            </div>
            <Link
              href="/equipment/machinery-ops"
              className="px-3 py-1 text-xs font-semibold rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/70 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 transition-colors flex items-center gap-1.5"
            >
              <Clock className="w-3.5 h-3.5" /> Machinery Op-Mgt
            </Link>
            <Link
              href="/equipment/rentals"
              className="px-3 py-1 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors flex items-center gap-1.5"
            >
              <FileText className="w-3.5 h-3.5 text-amber-500" /> Rental Agreements & EPCs
            </Link>
            <Link
              href="/equipment/maintenance"
              className="px-3 py-1 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors flex items-center gap-1.5"
            >
              <Wrench className="w-3.5 h-3.5" /> Maintenance & Job Cards
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
              EA-ED &amp; EA-ET &bull; Heavy Fleet Mobilization &amp; Site Transfers Hub
            </span>
          </div>
          <h1 className="text-2xl font-black text-gray-900 dark:text-white mt-1">
            Heavy Machinery Dispatch &amp; Project Site Allocations
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Mobilize excavators, bulldozers, rollers, boom pumps, and motor graders across active Ethiopian infrastructure corridors.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/equipment/deployment/reports/of-002"
            className="px-3 py-2 text-xs font-bold bg-amber-50 text-amber-700 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200 dark:border-amber-800 rounded-xl shadow-2xs transition flex items-center gap-1.5"
            title="Official Form OF/AGA/EAMD/002 - Equipment Daily Shift Log Dossier"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-amber-600" /> Daily Shift Log (OF-002)
          </Link>
          <Link
            href="/equipment/deployment/reports/of-015"
            className="px-3 py-2 text-xs font-bold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 rounded-xl shadow-2xs transition flex items-center gap-1.5"
            title="Official Form OF/AGA/EAMD/015 - Equipment De-mobilization & Handover Certificate"
          >
            <Truck className="w-3.5 h-3.5 text-emerald-600" /> De-mobilization (OF-015)
          </Link>
          <Link
            href="/equipment/deployment/reports/dispatch-pass"
            className="px-3 py-2 text-xs font-bold bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-950/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800 rounded-xl shadow-2xs transition flex items-center gap-1.5"
            title="Print Official Dispatch Pass (OF/AGA/EQP/001)"
          >
            <Printer className="w-3.5 h-3.5 text-blue-600" /> Dispatch Pass (OF-001)
          </Link>
          <Link
            href="/equipment/deployment/reports/transfer-order"
            className="px-3 py-2 text-xs font-bold bg-orange-50 text-orange-700 hover:bg-orange-100 dark:bg-orange-950/40 dark:text-orange-300 border border-orange-200 dark:border-orange-800 rounded-xl shadow-2xs transition flex items-center gap-1.5"
            title="Print Site-to-Site Transfer Order (OF/AGA/EQP/014)"
          >
            <RefreshCw className="w-3.5 h-3.5 text-orange-600" /> Transfer Order (OF-014)
          </Link>
          <Link
            href="/equipment/rentals"
            className="px-3 py-2 text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white rounded-xl shadow-sm transition flex items-center gap-1.5"
          >
            <FileText className="w-4 h-4" /> Rental Agreements &amp; EPCs
          </Link>
          <DispatchModal availableEquipment={availableEquipment} projects={projects} />
          <TransferModal activeDeployments={activeDeploymentsForTransfer} projects={projects} />
          <LogRentalModal availableEquipment={availableEquipment} projects={projects} />
          <button
            onClick={() => window.print()}
            className="p-3 bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 rounded-xl transition border border-gray-200 dark:border-slate-700"
            title="Print Executive Deployment Report"
          >
            <Printer className="w-5 h-5" />
          </button>
          <button
            onClick={handleExportCSV}
            className="p-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-sm transition"
            title="Export CSV Deployment Registry"
          >
            <Download className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Active Deployments */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Site Mobilizations
            </span>
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900">
              <Truck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-black text-blue-600 dark:text-blue-400">
            {activeCount} <span className="text-sm font-semibold text-gray-500">Deploys</span>
          </div>
          <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Fleet Utilization:</span>
            <span className="font-bold text-gray-900 dark:text-white">{fleetUtilization}% of {allEquipmentCount} units</span>
          </div>
          {/* Progress bar */}
          <div className="w-full bg-gray-100 dark:bg-slate-800 rounded-full h-1.5 mt-2 overflow-hidden">
            <div
              className="bg-blue-600 h-1.5 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(fleetUtilization, 100)}%` }}
            />
          </div>
        </div>

        {/* KPI 2: Depot Ready Reserves */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Depot Ready Reserves
            </span>
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900">
              <Building className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-black text-emerald-600 dark:text-emerald-400">
            {availableCount} <span className="text-sm font-semibold text-gray-500">Available</span>
          </div>
          <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Standby Location:</span>
            <span className="font-bold text-gray-900 dark:text-white">Akaki / Kality Yard</span>
          </div>
          <div className="mt-2 text-[11px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" /> Ready for immediate dispatch
          </div>
        </div>

        {/* KPI 3: Site-to-Site Relocations */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Direct Site Transfers
            </span>
            <div className="p-2 rounded-xl bg-orange-50 dark:bg-orange-950/50 text-orange-600 dark:text-orange-400 border border-orange-100 dark:border-orange-900">
              <RefreshCw className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-black text-orange-600 dark:text-orange-400">
            {transferredCount} <span className="text-sm font-semibold text-gray-500">Transfers</span>
          </div>
          <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Low-Bed Savings:</span>
            <span className="font-bold font-mono text-orange-600 dark:text-orange-400">
              {totalHaulageSavings.toLocaleString()} ETB
            </span>
          </div>
          <div className="mt-2 text-[11px] text-gray-500 dark:text-gray-400 flex items-center gap-1 font-medium">
            <Zap className="w-3.5 h-3.5 text-amber-500" /> Avoided central yard round-trips
          </div>
        </div>

        {/* KPI 4: Commercial Leases & Yield */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Commercial Leases
            </span>
            <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900">
              <CalendarCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-black text-indigo-600 dark:text-indigo-400">
            {commercialCount} <span className="text-sm font-semibold text-gray-500">Machines</span>
          </div>
          <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Run Rate (Hourly):</span>
            <span className="font-bold font-mono text-indigo-600 dark:text-indigo-400">
              {totalHourlyRevenue.toLocaleString()} ETB/hr
            </span>
          </div>
          <div className="mt-2 text-[11px] text-indigo-600 dark:text-indigo-400 flex items-center gap-1 font-medium">
            <DollarSign className="w-3.5 h-3.5" /> ~{Math.round(monthlyEstRevenue / 1000).toLocaleString()}k ETB/mo projected
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 dark:border-slate-800 pb-2">
        <div className="flex items-center gap-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab("active")}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition flex items-center gap-2 whitespace-nowrap ${
              activeTab === "active"
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
            }`}
          >
            <Truck className="w-4 h-4" />
            <span>Active Site Mobilizations ({activeCount})</span>
          </button>

          <button
            onClick={() => setActiveTab("history")}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition flex items-center gap-2 whitespace-nowrap ${
              activeTab === "history"
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
            }`}
          >
            <RefreshCw className="w-4 h-4" />
            <span>Transfer &amp; Demobilization Log ({initialDeployments.length - activeCount})</span>
          </button>

          <button
            onClick={() => setActiveTab("rentals")}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition flex items-center gap-2 whitespace-nowrap ${
              activeTab === "rentals"
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
            }`}
          >
            <CalendarCheck className="w-4 h-4" />
            <span>Commercial Rental Yield ({commercialCount})</span>
          </button>

          <button
            onClick={() => setActiveTab("shifts")}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition flex items-center gap-2 whitespace-nowrap ${
              activeTab === "shifts"
                ? "bg-amber-600 text-white shadow-sm"
                : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Daily Shift &amp; Fuel Logs (ER-01 &amp; FR-01) ({shiftLogs.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("compliance")}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition flex items-center gap-2 whitespace-nowrap ${
              activeTab === "compliance"
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
            }`}
          >
            <BadgeCheck className="w-4 h-4" />
            <span>ERA &amp; RTA Heavy Haulage Protocols</span>
          </button>
        </div>

        {/* View mode toggle */}
        {activeTab !== "compliance" && activeTab !== "shifts" && (
          <div className="flex items-center gap-1 bg-gray-100 dark:bg-slate-800 p-1 rounded-xl border border-gray-200 dark:border-slate-700">
            <button
              onClick={() => setViewMode("table")}
              className={`p-1.5 rounded-lg transition ${
                viewMode === "table"
                  ? "bg-white dark:bg-slate-900 text-blue-600 shadow-xs"
                  : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
              }`}
              title="Table View"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode("cards")}
              className={`p-1.5 rounded-lg transition ${
                viewMode === "cards"
                  ? "bg-white dark:bg-slate-900 text-blue-600 shadow-xs"
                  : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
              }`}
              title="Cards View"
            >
              <Grid className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Filter and Search Bar (Active for tabs 1-3) */}
      {activeTab !== "compliance" && activeTab !== "shifts" && (
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search machinery, code, plate, project..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3.5 py-2 text-xs rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
            {/* Category Filter */}
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            >
              <option value="ALL">All Machinery Categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            {/* Project Site Filter */}
            <select
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            >
              <option value="ALL">All Project Sites</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  [{p.code}] {p.name}
                </option>
              ))}
            </select>

            {/* Rental & Agreement Role Filter */}
            <select
              value={rentalFilter}
              onChange={(e) => setRentalFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            >
              <option value="ALL">All Ownership Roles / Leases</option>
              <option value="OWNED">Company Owned Assets (Internal)</option>
              <option value="HIRED_IN">Hired-In Leased (External Lessor)</option>
              <option value="HIRED_OUT">Hired-Out Commercial (Client Lease)</option>
              <option value="COMMERCIAL">Any Commercial Lease</option>
              <option value="INTERNAL">Internal Operations</option>
            </select>

            {(searchTerm || categoryFilter !== "ALL" || projectFilter !== "ALL" || rentalFilter !== "ALL") && (
              <button
                onClick={() => {
                  setSearchTerm("");
                  setCategoryFilter("ALL");
                  setProjectFilter("ALL");
                  setRentalFilter("ALL");
                }}
                className="px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      )}

      {/* TAB 1: ACTIVE SITE MOBILIZATIONS */}
      {activeTab === "active" && (
        <>
          {viewMode === "table" ? (
            <div className="bg-white dark:bg-slate-900 shadow-sm rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden">
              <div className="p-5 border-b border-gray-100 dark:border-slate-800 flex justify-between items-center">
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                    <Truck className="w-5 h-5 text-blue-600" />
                    Active Site Mobilizations Register
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    Live tracking of deployed heavy machinery, operating hour meters, and site assignments
                  </p>
                </div>
                <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 px-3 py-1 rounded-full border border-blue-200 dark:border-blue-800">
                  {filteredDeployments.length} Active Deployments
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full text-xs text-left">
                  <thead className="bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-700 uppercase tracking-wider">
                    <tr>
                      <th className="py-3 px-4">Equipment Machine</th>
                      <th className="py-3 px-4">Project Site</th>
                      <th className="py-3 px-4">Deploy Date &amp; Days</th>
                      <th className="py-3 px-4 text-right">Hour Meter (SMU)</th>
                      <th className="py-3 px-4 text-right">Rate / Charge</th>
                      <th className="py-3 px-4 text-center">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                    {filteredDeployments.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-gray-500 dark:text-gray-400 italic">
                          No active equipment deployments matching your filter criteria.
                        </td>
                      </tr>
                    ) : (
                      filteredDeployments.map((dep) => {
                        const daysOnSite = Math.max(
                          1,
                          Math.round(
                            (new Date().getTime() - new Date(dep.deployDate).getTime()) /
                              (1000 * 3600 * 24)
                          )
                        );
                        return (
                          <tr
                            key={dep.id}
                            className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition"
                          >
                            <td className="py-3.5 px-4">
                              <div className="font-bold text-gray-900 dark:text-white text-sm">
                                {dep.equipment.name}
                              </div>
                              <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-2 mt-0.5">
                                <span className="font-mono bg-gray-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-[10px] font-semibold text-gray-700 dark:text-gray-300">
                                  {dep.equipment.equipmentCode}
                                </span>
                                <span>&bull;</span>
                                <span className="font-mono bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 px-1.5 py-0.5 rounded text-[10px] font-semibold">
                                  {dep.equipment.plateNumber || "NO-PLATE"}
                                </span>
                                <span>&bull;</span>
                                <span>{dep.equipment.category}</span>
                              </div>
                              {dep.equipment.ownershipRole && (
                                <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                                  <span
                                    className={`px-1.5 py-0.2 rounded text-[9px] font-bold uppercase tracking-wider ${
                                      dep.equipment.ownershipRole === "OWNED"
                                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800"
                                        : dep.equipment.ownershipRole === "HIRED_IN"
                                        ? "bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 border border-purple-300 dark:border-purple-800"
                                        : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300 dark:border-amber-800"
                                    }`}
                                  >
                                    {dep.equipment.ownershipRole === "OWNED"
                                      ? "Owned"
                                      : dep.equipment.ownershipRole === "HIRED_IN"
                                      ? "Hired-In"
                                      : "Hired-Out"}
                                  </span>
                                  {dep.equipment.activeRentalAgreement && (
                                    <Link
                                      href={`/equipment/rentals?tab=agreements&search=${encodeURIComponent(dep.equipment.activeRentalAgreement.agreementNo)}`}
                                      className="font-mono text-[9px] font-bold text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-1 py-0.2 rounded border border-blue-200 dark:border-blue-900 hover:underline inline-flex items-center gap-0.5"
                                      title={`Agreement ${dep.equipment.activeRentalAgreement.agreementNo} (${dep.equipment.activeRentalAgreement.vendorOrCustomerName})`}
                                    >
                                      <span>{dep.equipment.activeRentalAgreement.agreementNo}</span>
                                    </Link>
                                  )}
                                </div>
                              )}
                            </td>

                            <td className="py-3.5 px-4">
                              <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                                <MapPin className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                                <span>{dep.project.name}</span>
                              </div>
                              <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5 flex items-center gap-1 font-mono">
                                <span className="font-bold">{dep.project.code}</span>
                                {dep.project.location && <span>&bull; {dep.project.location}</span>}
                              </div>
                            </td>

                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <div className="font-medium text-gray-900 dark:text-white">
                                {formatDeterministicDate(dep.deployDate)}
                              </div>
                              <div className="text-[10px] text-blue-600 dark:text-blue-400 font-semibold mt-0.5">
                                {daysOnSite} days on site
                              </div>
                            </td>

                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                              {dep.meterReading ? (
                                <span className="font-mono font-bold text-gray-900 dark:text-white">
                                  {Number(dep.meterReading).toLocaleString()}{" "}
                                  <span className="text-[10px] font-normal text-gray-500">hrs</span>
                                </span>
                              ) : (
                                <span className="text-gray-400 italic">Unrecorded</span>
                              )}
                            </td>

                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                              {dep.rentalRate && Number(dep.rentalRate) > 0 ? (
                                <div>
                                  <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                                    {Number(dep.rentalRate).toLocaleString()}
                                  </span>
                                  <span className="text-[10px] text-gray-500 ml-1">ETB/hr</span>
                                  <div className="text-[9px] font-bold uppercase text-indigo-500">
                                    Commercial Lease
                                  </div>
                                </div>
                              ) : (
                                <span className="px-2 py-0.5 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 rounded text-[10px] font-semibold border border-blue-200 dark:border-blue-800">
                                  Internal Project
                                </span>
                              )}
                            </td>

                            <td className="py-3.5 px-4 text-center whitespace-nowrap">
                              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                                {dep.status}
                              </span>
                            </td>

                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                              <div className="flex items-center justify-end gap-1.5">
                                <LogTimeSheetModal deployment={dep} />
                                <button
                                  type="button"
                                  onClick={() => {
                                    setShiftModalDeployment({
                                      id: dep.id,
                                      equipmentId: dep.equipmentId,
                                      projectId: dep.projectId,
                                      operatorName: dep.operatorName,
                                      closingSmu: dep.closingSmu,
                                      openingSmu: dep.openingSmu,
                                      equipment: dep.equipment,
                                      project: dep.project,
                                    });
                                    setIsLogShiftModalOpen(true);
                                  }}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:hover:bg-amber-900/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-xs font-bold transition shadow-2xs"
                                  title="Record Daily Shift & Fuel Voucher (Model ER-01 & FR-01)"
                                >
                                  <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                                  <span>Shift (ER-01)</span>
                                </button>
                                {dep.rentalRate && Number(dep.rentalRate) > 0 ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => openRentalDoc(dep, "PAYMENT_CERT")}
                                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-bold transition shadow-2xs"
                                      title="Payment Certificate (Model EPC-01)"
                                    >
                                      <BadgeCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                      <span>EPC-01</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => openRentalDoc(dep, "AGREEMENT")}
                                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:hover:bg-amber-900/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-xs font-bold transition shadow-2xs"
                                      title="Rental Agreement (Model ERA-01)"
                                    >
                                      <FileText className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                                      <span>ERA-01</span>
                                    </button>
                                  </>
                                ) : null}
                                <button
                                  onClick={() => openDeploymentWorkOrder(dep)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:hover:bg-blue-900/60 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-xs font-bold transition shadow-2xs"
                                  title="Work Order (Model ED-01)"
                                >
                                  <FileText className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                                  <span>ED-01</span>
                                </button>
                                <ViewDeploymentModal deployment={dep} />
                                <EditDeploymentModal deployment={dep} projects={projects} />
                                <DemobilizeButton
                                  deploymentId={dep.id}
                                  equipmentName={dep.equipment.name}
                                />
                                <DeleteDeploymentButton
                                  deploymentId={dep.id}
                                  equipmentName={dep.equipment.name}
                                  projectName={dep.project.name}
                                  status={dep.status}
                                />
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
          ) : (
            /* Cards View */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredDeployments.length === 0 ? (
                <div className="col-span-full py-12 text-center text-gray-500 dark:text-gray-400 italic bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800">
                  No active machinery deployments matching your criteria.
                </div>
              ) : (
                filteredDeployments.map((dep) => {
                  const daysOnSite = Math.max(
                    1,
                    Math.round(
                      (new Date().getTime() - new Date(dep.deployDate).getTime()) /
                        (1000 * 3600 * 24)
                    )
                  );
                  return (
                    <div
                      key={dep.id}
                      className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between hover:border-blue-300 dark:hover:border-blue-800 transition"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-[10px] font-mono font-bold bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 px-2 py-0.5 rounded">
                              {dep.equipment.equipmentCode}
                            </span>
                            <h4 className="text-base font-black text-gray-900 dark:text-white mt-1">
                              {dep.equipment.name}
                            </h4>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              {dep.equipment.category} &bull; Plate:{" "}
                              <span className="font-mono font-semibold text-gray-700 dark:text-gray-300">
                                {dep.equipment.plateNumber || "N/A"}
                              </span>
                            </p>
                            {dep.equipment.ownershipRole && (
                              <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                                    dep.equipment.ownershipRole === "OWNED"
                                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800"
                                      : dep.equipment.ownershipRole === "HIRED_IN"
                                      ? "bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 border border-purple-300 dark:border-purple-800"
                                      : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300 dark:border-amber-800"
                                  }`}
                                >
                                  {dep.equipment.ownershipRole === "OWNED"
                                    ? "Company Owned Asset"
                                    : dep.equipment.ownershipRole === "HIRED_IN"
                                    ? "Hired-In Leased (Vendor)"
                                    : "Hired-Out Commercial (Client)"}
                                </span>
                              </div>
                            )}
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                            {dep.status}
                          </span>
                        </div>

                        <div className="mt-4 p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl space-y-2 border border-gray-100 dark:border-slate-800">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-gray-500 dark:text-gray-400 flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 text-blue-500" /> Site:
                            </span>
                            <span className="font-bold text-gray-900 dark:text-white text-right truncate max-w-[180px]">
                              {dep.project.name}
                            </span>
                          </div>

                          <div className="flex items-center justify-between text-xs">
                            <span className="text-gray-500 dark:text-gray-400 flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 text-blue-500" /> Mobilized:
                            </span>
                            <span className="font-medium text-gray-900 dark:text-white">
                              {formatDeterministicDate(dep.deployDate)} ({daysOnSite}d)
                            </span>
                          </div>

                          <div className="flex items-center justify-between text-xs">
                            <span className="text-gray-500 dark:text-gray-400 flex items-center gap-1">
                              <Gauge className="w-3.5 h-3.5 text-blue-500" /> SMU Meter:
                            </span>
                            <span className="font-mono font-bold text-gray-900 dark:text-white">
                              {dep.meterReading ? `${Number(dep.meterReading).toLocaleString()} hrs` : "Unrecorded"}
                            </span>
                          </div>

                          <div className="flex items-center justify-between text-xs pt-1 border-t border-gray-200/60 dark:border-slate-700/60">
                            <span className="text-gray-500 dark:text-gray-400">Tariff:</span>
                            {dep.rentalRate && Number(dep.rentalRate) > 0 ? (
                              <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                                {Number(dep.rentalRate).toLocaleString()} ETB/hr (Commercial)
                              </span>
                            ) : (
                              <span className="text-blue-600 dark:text-blue-400 font-semibold text-[11px]">
                                Internal Cost Center
                              </span>
                            )}
                          </div>
                        </div>

                        {dep.equipment.activeRentalAgreement && (
                          <div className="mt-2.5 p-2.5 bg-blue-50/70 dark:bg-blue-950/30 rounded-xl border border-blue-200 dark:border-blue-900/60 space-y-1.5 text-xs">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-bold text-blue-900 dark:text-blue-300 flex items-center gap-1">
                                <FileText className="w-3 h-3" />
                                <span>ERA Agreement:</span>
                              </span>
                              <Link
                                href={`/equipment/rentals?tab=agreements&search=${encodeURIComponent(dep.equipment.activeRentalAgreement.agreementNo)}`}
                                className="font-mono text-[10px] font-bold text-blue-700 dark:text-blue-400 hover:underline"
                              >
                                {dep.equipment.activeRentalAgreement.agreementNo}
                              </Link>
                            </div>
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="text-gray-500 dark:text-gray-400">Partner:</span>
                              <span className="font-semibold text-gray-800 dark:text-gray-200 truncate max-w-[150px]">
                                {dep.equipment.activeRentalAgreement.vendorOrCustomerName}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="text-gray-500 dark:text-gray-400">Locked Rate:</span>
                              <span className="font-mono font-bold text-amber-700 dark:text-amber-400">
                                {Number(dep.equipment.activeRentalAgreement.agreedHourlyRate).toLocaleString()} ETB/hr
                              </span>
                            </div>
                            <div className="pt-1 border-t border-blue-200/60 dark:border-blue-900/40 flex items-center justify-between">
                              <span className="text-[9px] text-gray-500">
                                {dep.equipment.activeRentalAgreement.fuelMode}
                              </span>
                              <Link
                                href={`/equipment/rentals?action=new-cert&agreementId=${dep.equipment.activeRentalAgreement.id}`}
                                className="text-[10px] font-bold text-blue-700 hover:text-blue-800 dark:text-blue-300 hover:underline"
                              >
                                + Issue EPC &rarr;
                              </Link>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="mt-4 pt-3 border-t border-gray-100 dark:border-slate-800 flex flex-wrap justify-end gap-1.5">
                        <LogTimeSheetModal deployment={dep} />
                        <button
                          type="button"
                          onClick={() => {
                            setShiftModalDeployment({
                              id: dep.id,
                              equipmentId: dep.equipmentId,
                              projectId: dep.projectId,
                              operatorName: dep.operatorName,
                              closingSmu: dep.closingSmu,
                              openingSmu: dep.openingSmu,
                              equipment: dep.equipment,
                              project: dep.project,
                            });
                            setIsLogShiftModalOpen(true);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200 dark:border-amber-800 transition"
                          title="Record Daily Shift & Fuel Voucher (Model ER-01 & FR-01)"
                        >
                          <Clock className="w-3.5 h-3.5" />
                          <span>Shift (ER-01)</span>
                        </button>
                        {dep.rentalRate && Number(dep.rentalRate) > 0 ? (
                          <>
                            <button
                              type="button"
                              onClick={() => openRentalDoc(dep, "PAYMENT_CERT")}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 transition"
                              title="Payment Certificate (Model EPC-01)"
                            >
                              <BadgeCheck className="w-3.5 h-3.5" />
                              <span>EPC-01</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openRentalDoc(dep, "AGREEMENT")}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200 dark:border-amber-800 transition"
                              title="Rental Agreement (Model ERA-01)"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>ERA-01</span>
                            </button>
                          </>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => openDeploymentWorkOrder(dep)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-300 dark:hover:bg-blue-900/50 border border-blue-200 dark:border-blue-800 transition"
                          title="Print Official Work Order (Model ED-01)"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>ED-01</span>
                        </button>
                        <ViewDeploymentModal deployment={dep} />
                        <EditDeploymentModal deployment={dep} projects={projects} />
                        <DemobilizeButton
                          deploymentId={dep.id}
                          equipmentName={dep.equipment.name}
                        />
                        <DeleteDeploymentButton
                          deploymentId={dep.id}
                          equipmentName={dep.equipment.name}
                          projectName={dep.project.name}
                          status={dep.status}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </>
      )}

      {/* TAB 2: HISTORICAL DEPLOYMENT & SITE TRANSFER LOG */}
      {activeTab === "history" && (
        <div className="bg-white dark:bg-slate-900 shadow-sm rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden">
          <div className="p-5 border-b border-gray-100 dark:border-slate-800 flex justify-between items-center">
            <div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <RefreshCw className="w-5 h-5 text-orange-600" />
                Historical Deployment, Site Transfers &amp; Demobilization Archive
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Full chronological ledger of direct site-to-site machinery relocations and completed demobilizations
              </p>
            </div>
            <span className="text-xs font-semibold text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/40 px-3 py-1 rounded-full border border-orange-200 dark:border-orange-800">
              {filteredDeployments.length} Historical Records
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-xs text-left">
              <thead className="bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-700 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Equipment Machine</th>
                  <th className="py-3 px-4">Previous Project Site</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4">Initial Mobilization</th>
                  <th className="py-3 px-4">Transfer / Return Date</th>
                  <th className="py-3 px-4 text-right">Handover SMU</th>
                  <th className="py-3 px-4 text-right">Settlement Rate</th>
                  <th className="py-3 px-4 text-right">Dispatch Doc</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {filteredDeployments.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-gray-500 dark:text-gray-400 italic">
                      No historical deployment or transfer records found matching your filters.
                    </td>
                  </tr>
                ) : (
                  filteredDeployments.map((dep) => (
                    <tr
                      key={dep.id}
                      className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition"
                    >
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-gray-900 dark:text-white text-sm">
                          {dep.equipment.name}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-2 mt-0.5">
                          <span className="font-mono bg-gray-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-[10px] font-semibold">
                            {dep.equipment.equipmentCode}
                          </span>
                          <span>&bull;</span>
                          <span className="font-mono">{dep.equipment.plateNumber || "NO-PLATE"}</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                          <span>{dep.project.name}</span>
                        </div>
                        <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5 font-mono">
                          {dep.project.code}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                            dep.status === "TRANSFERRED"
                              ? "bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-400 border border-orange-200 dark:border-orange-800"
                              : "bg-gray-100 text-gray-700 dark:bg-slate-800 dark:text-gray-300 border border-gray-200 dark:border-slate-700"
                          }`}
                        >
                          {dep.status}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap text-gray-700 dark:text-gray-300 font-medium">
                        {formatDeterministicDate(dep.deployDate)}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {dep.transferDate ? (
                          <div className="text-orange-600 dark:text-orange-400 font-semibold">
                            Transferred: {formatDeterministicDate(dep.transferDate)}
                          </div>
                        ) : dep.returnDate ? (
                          <div className="text-gray-600 dark:text-gray-300 font-medium">
                            Returned: {formatDeterministicDate(dep.returnDate)}
                          </div>
                        ) : (
                          <span className="text-gray-400 italic">&mdash;</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap font-mono font-bold text-gray-900 dark:text-white">
                        {dep.meterReading ? (
                          <span>{Number(dep.meterReading).toLocaleString()} hrs</span>
                        ) : (
                          <span className="text-gray-400 italic">&mdash;</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {dep.rentalRate && Number(dep.rentalRate) > 0 ? (
                          <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                            {Number(dep.rentalRate).toLocaleString()} ETB/hr
                          </span>
                        ) : (
                          <span className="text-gray-500 dark:text-gray-400 text-[11px]">
                            Internal
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openDeploymentWorkOrder(dep)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md bg-gray-100 hover:bg-blue-50 text-gray-700 hover:text-blue-700 dark:bg-slate-800 dark:hover:bg-blue-950/40 dark:text-gray-300 dark:hover:text-blue-300 border border-gray-200 dark:border-slate-700 transition"
                          title="Print ED-01 Work Order"
                        >
                          <FileText className="w-3 h-3 text-blue-600" />
                          <span>ED-01 Doc</span>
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

      {/* TAB 3: COMMERCIAL RENTAL YIELD & BILLING LEDGER */}
      {activeTab === "rentals" && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <div className="flex items-center gap-2">
                <CalendarCheck className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  Third-Party Commercial Machinery Leasing Ledger
                </h3>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Leasing heavy machinery assets to external subcontract partners under commercial equipment tariff agreements
              </p>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider font-semibold">
                  Hourly Billing Run-Rate
                </div>
                <div className="text-xl font-black font-mono text-indigo-600 dark:text-indigo-400">
                  {totalHourlyRevenue.toLocaleString()} ETB / hr
                </div>
              </div>
              <div className="h-8 w-px bg-gray-200 dark:bg-slate-800 hidden sm:block" />
              <div className="text-right">
                <div className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider font-semibold">
                  Projected Monthly Yield
                </div>
                <div className="text-xl font-black font-mono text-emerald-600 dark:text-emerald-400">
                  {monthlyEstRevenue.toLocaleString()} ETB
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 shadow-sm rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs text-left">
                <thead className="bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-700 uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Machinery Asset</th>
                    <th className="py-3 px-4">Lessee &amp; Agreement</th>
                    <th className="py-3 px-4 text-right">Tariff / Rate</th>
                    <th className="py-3 px-4 text-right">SMU &amp; Hours</th>
                    <th className="py-3 px-4 text-right">Fuel Telemetry</th>
                    <th className="py-3 px-4 text-right">Trips / KM</th>
                    <th className="py-3 px-4 text-right">Net Certified (ETB)</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {commercialDeployments.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-gray-500 dark:text-gray-400 italic">
                        No active commercial leases logged. Click &ldquo;Log Commercial Rental&rdquo; to lease available machinery.
                      </td>
                    </tr>
                  ) : (
                    commercialDeployments.map((dep) => {
                      const rate = Number(dep.hourlyRate || dep.rentalRate || 0);
                      const workingHours = Number(dep.totalWorkingHours || 160);
                      const gross = rate * workingHours;
                      const vat15 = gross * 0.15;
                      const wht3 = gross * (Number(dep.whtPercent ?? 3) / 100);
                      const netPayable = gross + vat15 - wht3;

                      return (
                        <tr
                          key={dep.id}
                          className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition"
                        >
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-gray-900 dark:text-white text-sm">
                              {dep.equipment.name}
                            </div>
                            <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-2 mt-0.5">
                              <span className="font-mono bg-gray-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-[10px] font-semibold text-gray-700 dark:text-gray-300">
                                {dep.equipment.equipmentCode}
                              </span>
                              <span>&bull;</span>
                              <span className="font-mono text-blue-600 dark:text-blue-400">
                                {dep.equipment.plateNumber || "NO-PLATE"}
                              </span>
                              <span>&bull;</span>
                              <span>{dep.equipment.category}</span>
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="font-bold text-gray-900 dark:text-white">
                              {dep.customerName || "Oromia Roads & Transport Construction"}
                            </div>
                            <div className="text-[11px] text-gray-500 dark:text-gray-400 font-mono mt-0.5 flex items-center gap-1.5">
                              <span>Lic: {dep.licenseNumber || "OR/MOT/9941"}</span>
                              <span>&bull;</span>
                              <span>TIN: {dep.customerTin || "0038918231"}</span>
                            </div>
                            <div className="text-[10px] text-blue-600 dark:text-blue-400 font-medium">
                              Site: {dep.location || dep.project.name}
                            </div>
                          </td>

                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="font-mono font-bold text-indigo-600 dark:text-indigo-400 text-sm">
                              {rate.toLocaleString()} ETB/hr
                            </div>
                            <div className="text-[10px] text-gray-500 font-mono">
                              Daily: {(rate * 8).toLocaleString()} ETB
                            </div>
                            <div className="text-[9px] text-emerald-600 font-bold uppercase">
                              15% VAT &bull; 3% WHT
                            </div>
                          </td>

                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="font-mono font-bold text-gray-900 dark:text-white">
                              {workingHours} hrs worked
                            </div>
                            <div className="text-[10px] text-gray-500 font-mono">
                              Opening: {dep.openingSmu || dep.meterReading || 3210} hrs
                            </div>
                            <div className="text-[10px] text-orange-600 font-mono">
                              Idle: {dep.idleHours || 12}h | Brk: {dep.breakdownHours || 4}h
                            </div>
                          </td>

                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="font-mono font-bold text-blue-900 dark:text-blue-300">
                              {(dep.fuelSuppliedLiters || 4560).toLocaleString()} L
                            </div>
                            <div className="text-[10px] text-gray-500 font-mono">
                              {dep.fuelBurnRate || 28.5} L/hr burn
                            </div>
                          </td>

                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="font-mono font-bold text-gray-900 dark:text-white">
                              {dep.totalTrips || 184} trips
                            </div>
                            <div className="text-[10px] text-gray-500 font-mono">
                              {(dep.totalKm || 4260).toLocaleString()} KM
                            </div>
                          </td>

                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="font-mono font-black text-emerald-600 dark:text-emerald-400 text-sm">
                              {netPayable.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                            </div>
                            <div className="text-[9px] text-gray-400 font-mono">
                              Gross: {gross.toLocaleString()} ETB
                            </div>
                            <div className="text-[9px] text-emerald-700 font-mono">
                              +VAT: {vat15.toLocaleString()} | -WHT: {wht3.toLocaleString()}
                            </div>
                          </td>

                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1.5">
                              <LogTimeSheetModal deployment={dep} />
                              <button
                                type="button"
                                onClick={() => openRentalDoc(dep, "AGREEMENT")}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200 dark:border-amber-800 transition"
                                title="Print Commercial Agreement (Model ERA-01)"
                              >
                                <FileText className="w-3.5 h-3.5" />
                                <span>ERA-01</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => openRentalDoc(dep, "PAYMENT_CERT")}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 transition"
                                title="Print Payment Certificate (Model EPC-01)"
                              >
                                <BadgeCheck className="w-3.5 h-3.5" />
                                <span>EPC-01</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => openDeploymentWorkOrder(dep)}
                                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800 transition"
                                title="Work Order (Model ED-01)"
                              >
                                <FileText className="w-3.5 h-3.5" />
                                <span>ED-01</span>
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
        </div>
      )}

      {/* TAB 4: MACHINERY DAILY SHIFT LOGS & FUEL REQUISITIONS (MODEL ER-01 & FR-01) */}
      {activeTab === "shifts" && (
        <div className="space-y-6">
          {/* Header & Subtitle */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800">
                  Model ER-01 &bull; Model FR-01 &bull; SOP AGA-EQ-SMU-012
                </span>
              </div>
              <h2 className="text-xl font-black text-gray-900 dark:text-white mt-1">
                Project Machinery Daily Shift Logs &amp; Site Fuel Vouchers
              </h2>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                የዕለት የማሽነሪ የሥራ ሰዓት፣ ስራ ፈት/ብልሽት፣ የነዳጅ ወጪ ቫውቸር እና የጉዞ መመዝገቢያ ማዕከል
              </p>
            </div>
            <button
              onClick={() => {
                setShiftModalDeployment(null);
                setIsLogShiftModalOpen(true);
              }}
              className="px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold shadow flex items-center gap-2 transition"
            >
              <Clock className="w-4 h-4" />
              <span>+ Record Daily Shift (ER-01 / FR-01)</span>
            </button>
          </div>

          {/* 5 Shift KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Shift Logs
              </span>
              <div className="mt-1 text-2xl font-black text-amber-600 dark:text-amber-400">
                {shiftLogs.length} <span className="text-xs font-medium text-gray-400">Recorded</span>
              </div>
              <div className="text-[10px] text-gray-400 mt-1">Day, Night &amp; Overtime shifts</div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Total Operating SMU
              </span>
              <div className="mt-1 text-2xl font-black text-emerald-600 dark:text-emerald-400">
                {totalShiftOperatingHours.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}{" "}
                <span className="text-xs font-medium text-gray-400">Hours</span>
              </div>
              <div className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-1">Net productive machine hours</div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Diesel Requisitioned
              </span>
              <div className="mt-1 text-2xl font-black text-blue-600 dark:text-blue-400">
                {totalShiftFuelLiters.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}{" "}
                <span className="text-xs font-medium text-gray-400">Liters</span>
              </div>
              <div className="text-[10px] text-blue-600 dark:text-blue-400 mt-1">Model FR-01 Gas Oil coupons</div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Fleet Avg Burn Rate
              </span>
              <div className="mt-1 text-2xl font-black text-indigo-600 dark:text-indigo-400">
                {fleetAvgBurnRate.toFixed(2)}{" "}
                <span className="text-xs font-medium text-gray-400">L/hr</span>
              </div>
              <div className="text-[10px] text-indigo-600 dark:text-indigo-400 mt-1">Consumption telemetry index</div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Haulage Output
              </span>
              <div className="mt-1 text-2xl font-black text-purple-600 dark:text-purple-400">
                {totalShiftTrips}{" "}
                <span className="text-xs font-medium text-gray-400">Trips</span>
              </div>
              <div className="text-[10px] text-purple-600 dark:text-purple-400 mt-1">
                {totalShiftKm.toLocaleString()} KM hauled distance
              </div>
            </div>
          </div>

          {/* Search & Filter Ribbon */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xs flex flex-col md:flex-row gap-3 items-center justify-between">
            <div className="relative w-full md:w-96">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search machinery, plate, operator, station, coupon..."
                value={shiftSearchTerm}
                onChange={(e) => setShiftSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3.5 py-2 text-xs rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
              <select
                value={shiftTypeFilter}
                onChange={(e) => setShiftTypeFilter(e.target.value)}
                className="px-3 py-2 text-xs rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium"
              >
                <option value="ALL">All Shift Types (ፈረቃዎች)</option>
                <option value="DAY">☀️ Day Shift (የቀን ፈረቃ)</option>
                <option value="NIGHT">🌙 Night Shift (የሌሊት ፈረቃ)</option>
                <option value="OVERTIME">⚡ Overtime Shift (የትርፍ ሰዓት)</option>
              </select>

              <button
                onClick={() => {
                  setShiftSearchTerm("");
                  setShiftTypeFilter("ALL");
                }}
                className="px-3 py-2 text-xs text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition"
              >
                Clear
              </button>
            </div>
          </div>

          {/* Shift Logs Table */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-gray-50/80 dark:bg-slate-800/80 border-b border-gray-200 dark:border-slate-800 font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 text-[10px]">
                    <th className="py-3 px-4">Date &amp; Shift</th>
                    <th className="py-3 px-4">Machinery Asset</th>
                    <th className="py-3 px-4">Project &amp; Station</th>
                    <th className="py-3 px-4">Operator</th>
                    <th className="py-3 px-4 text-right">SMU Telemetry (Hrs)</th>
                    <th className="py-3 px-4 text-right">Fuel Voucher (FR-01)</th>
                    <th className="py-3 px-4 text-right">Haulage</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Official Documents</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {filteredShiftLogs.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-10 text-center text-gray-500 italic">
                        No machinery shift logs found matching the filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredShiftLogs.map((log) => {
                      const logDateStr = formatDeterministicDate(log.logDate);
                      const shiftBadgeClass =
                        log.shiftType === "DAY"
                          ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                          : log.shiftType === "NIGHT"
                          ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300"
                          : "bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300";

                      return (
                        <tr
                          key={log.id}
                          className="hover:bg-gray-50/60 dark:hover:bg-slate-800/50 transition"
                        >
                          {/* Date & Shift */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="font-bold text-gray-900 dark:text-white">
                              {logDateStr}
                            </div>
                            <div className="mt-1">
                              <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold ${shiftBadgeClass}`}>
                                {log.shiftType === "DAY" ? "☀️ DAY" : log.shiftType === "NIGHT" ? "🌙 NIGHT" : "⚡ OVERTIME"}
                              </span>
                            </div>
                          </td>

                          {/* Machinery Asset */}
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-gray-900 dark:text-white">
                              {log.equipmentName || "Machinery"}
                            </div>
                            <div className="text-[10px] text-gray-500 flex items-center gap-1.5 mt-0.5">
                              <span className="font-mono font-semibold bg-gray-100 dark:bg-slate-800 px-1 rounded">
                                {log.equipmentCode}
                              </span>
                              <span>&bull;</span>
                              <span className="font-mono bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 px-1 rounded">
                                {log.plateNumber || "NO PLATE"}
                              </span>
                            </div>
                            <div className="text-[10px] text-gray-400 mt-0.5">{log.category}</div>
                          </td>

                          {/* Project & Station */}
                          <td className="py-3.5 px-4">
                            <div className="font-medium text-gray-900 dark:text-white">
                              {log.projectName || "Site"}
                            </div>
                            <div className="text-[10px] text-amber-700 dark:text-amber-400 font-mono mt-0.5">
                              {log.workingStation || "Station not specified"}
                            </div>
                            <div className="text-[10px] text-gray-500 truncate max-w-xs mt-0.5" title={log.activityDesc}>
                              {log.activityDesc}
                            </div>
                          </td>

                          {/* Operator */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="font-medium text-gray-900 dark:text-white">
                              {log.operatorName}
                            </div>
                            {log.operatorId && (
                              <div className="text-[10px] text-gray-400 font-mono">
                                ID: {log.operatorId}
                              </div>
                            )}
                          </td>

                          {/* SMU Hours Telemetry */}
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                              {Number(log.workingHours).toFixed(1)} hrs net
                            </div>
                            <div className="text-[10px] text-gray-400 font-mono">
                              {Number(log.openingSmu).toFixed(1)} ➔ {Number(log.closingSmu).toFixed(1)} ({Number(log.totalHours).toFixed(1)}h)
                            </div>
                            {(Number(log.idleHours) > 0 || Number(log.breakdownHours) > 0) && (
                              <div className="text-[10px] font-mono mt-0.5 flex items-center justify-end gap-1.5">
                                {Number(log.idleHours) > 0 && (
                                  <span className="text-amber-600" title={log.idleReason || "Idle"}>
                                    Idle: {Number(log.idleHours).toFixed(1)}h
                                  </span>
                                )}
                                {Number(log.breakdownHours) > 0 && (
                                  <span className="text-red-600 font-bold" title={log.breakdownReason || "Breakdown"}>
                                    Brk: {Number(log.breakdownHours).toFixed(1)}h
                                  </span>
                                )}
                              </div>
                            )}
                          </td>

                          {/* Fuel Telemetry */}
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="font-mono font-bold text-blue-600 dark:text-blue-400 text-sm">
                              {Number(log.fuelLiters).toFixed(1)} L
                            </div>
                            {log.fuelBurnRate && (
                              <div className="text-[10px] text-blue-700 dark:text-blue-300 font-mono">
                                {Number(log.fuelBurnRate).toFixed(1)} L/hr burn
                              </div>
                            )}
                            {log.fuelCouponNo && (
                              <div className="text-[9px] text-gray-400 font-mono">
                                #{log.fuelCouponNo}
                              </div>
                            )}
                          </td>

                          {/* Haulage */}
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="font-mono font-medium text-gray-900 dark:text-white">
                              {log.tripsCount || 0} trips
                            </div>
                            {log.hauledDistanceKm && (
                              <div className="text-[10px] text-gray-500 font-mono">
                                {Number(log.hauledDistanceKm).toFixed(1)} KM
                              </div>
                            )}
                          </td>

                          {/* Status */}
                          <td className="py-3.5 px-4 text-center whitespace-nowrap">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                              {log.status}
                            </span>
                            {log.verifiedBy && (
                              <div className="text-[9px] text-gray-400 truncate max-w-[120px] mt-0.5" title={log.verifiedBy}>
                                {log.verifiedBy.split(" ")[0]}
                              </div>
                            )}
                          </td>

                          {/* Document Actions */}
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => openShiftDoc(log, "ER_01")}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200 dark:border-amber-800 transition"
                                title="Print Machinery Daily Shift Log Sheet (Model ER-01)"
                              >
                                <FileText className="w-3.5 h-3.5" />
                                <span>ER-01</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => openShiftDoc(log, "FR_01")}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800 transition"
                                title="Print Fuel Requisition & Consumption Voucher (Model FR-01)"
                              >
                                <Fuel className="w-3.5 h-3.5" />
                                <span>FR-01</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteShift(log.id)}
                                disabled={deletingShiftId === log.id}
                                className="p-1 text-gray-400 hover:text-red-600 dark:hover:text-red-400 transition"
                                title="Delete Shift Log"
                              >
                                ✕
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
        </div>
      )}

      {/* TAB 5: STATUTORY ERA & RTA TRANSPORT PROTOCOLS */}
      {activeTab === "compliance" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-slate-800 shadow-sm">
            <h3 className="text-base font-bold text-gray-900 dark:text-white mb-2 flex items-center gap-2">
              <BadgeCheck className="w-5 h-5 text-blue-600" />
              Ethiopian Roads Administration (ERA) &amp; Road Transport Authority (RTA) Heavy Machinery Mobilization Mandate
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed mb-6">
              Compliance directives governing inter-site transport, low-bed trailer logistics, axle load limits, and machinery technical fitness under the Ethiopian Standard Technical Specifications (Division 1200) and RTA Directive No. 43/2012.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {/* Card 1: ERA Division 1200 */}
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700/80 space-y-3">
                <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 font-bold text-sm">
                  <Truck className="w-4 h-4" />
                  <span>ERA Division 1200: Plant &amp; Equipment</span>
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                  Contractor must mobilize all critical machinery specified in the Contract Schedule within 28 days of the Commencement Notice. Machines must undergo joint inspection by the Supervising Engineer prior to certifying site readiness.
                </p>
                <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-gray-100 dark:border-slate-800 text-[11px] space-y-1">
                  <div className="font-semibold text-gray-700 dark:text-gray-300">&bull; Minimum Mechanical Availability: 85%</div>
                  <div className="font-semibold text-gray-700 dark:text-gray-300">&bull; Engine Smoke Opacity: &le; 2.5 m⁻¹</div>
                  <div className="font-semibold text-gray-700 dark:text-gray-300">&bull; Mandatory ROPS / FOPS Canopy Certification</div>
                </div>
                <div className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                  Standard Ref: ERA-TS-DIV-1200-2013
                </div>
              </div>

              {/* Card 2: RTA Wide Load & Low-Bed Transport */}
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700/80 space-y-3">
                <div className="flex items-center gap-2 text-orange-600 dark:text-orange-400 font-bold text-sm">
                  <ShieldAlert className="w-4 h-4" />
                  <span>RTA Directive No. 43/2012: Wide Load Transit</span>
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                  Crawler machines (excavators, dozers) are strictly prohibited from walking on public asphalt corridors. Multi-axle low-bed transit is mandatory with strict axle load limits (maximum 10 tons per single axle, 18 tons per tandem axle).
                </p>
                <div className="p-3 bg-white dark:bg-white/5 rounded-xl border border-gray-100 dark:border-slate-800 text-[11px] space-y-1">
                  <div className="font-semibold text-gray-700 dark:text-gray-300">&bull; Transport Width &gt; 3.00m: Police Escort Required</div>
                  <div className="font-semibold text-gray-700 dark:text-gray-300">&bull; Daylight Transit Only: 06:00 to 18:00 Hours</div>
                  <div className="font-semibold text-gray-700 dark:text-gray-300">&bull; Front &amp; Rear Amber Warning Beacons</div>
                </div>
                <div className="text-[10px] font-bold text-orange-600 dark:text-orange-400 uppercase tracking-wider">
                  Mandate: RTA Directive No. 43/2012
                </div>
              </div>

              {/* Card 3: Daily Operator SMU Logbook */}
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700/80 space-y-3">
                <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold text-sm">
                  <Gauge className="w-4 h-4" />
                  <span>SOP AGA-EQ-SMU-012: Daily Service Card</span>
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                  Every deployed machine operator must maintain a daily equipment logbook. Closing SMU readings must be countersigned daily by the Site Foreman and submitted weekly to the Plant &amp; Fleet Logistics Controller.
                </p>
                <div className="p-3 bg-white dark:bg-white/5 rounded-xl border border-gray-100 dark:border-slate-800 text-[11px] space-y-1">
                  <div className="font-semibold text-gray-700 dark:text-gray-300">&bull; Daily Diesel Fuel Delivery Reconciliation</div>
                  <div className="font-semibold text-gray-700 dark:text-gray-300">&bull; Pre-shift 360° Walkaround Inspection</div>
                  <div className="font-semibold text-gray-700 dark:text-gray-300">&bull; Engine Oil &amp; Hydraulic Fluid Level Checks</div>
                </div>
                <div className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                  Internal Quality SOP: AGA-EQ-SMU-012
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Official Heavy Equipment Deployment Work Order Modal (Model ED-01) */}
      <EquipmentDeploymentModal
        deployment={selectedDeployment}
        isOpen={!!selectedDeployment}
        onClose={() => setSelectedDeployment(null)}
      />

      {/* Official Equipment Rental Agreement (Model ERA-01) & Payment Certificate (Model EPC-01) */}
      <EquipmentRentalPaymentModal
        data={selectedRentalDoc}
        isOpen={isRentalDocOpen}
        onClose={() => setIsRentalDocOpen(false)}
        defaultDocType={rentalDocType}
      />

      {/* Official Equipment Daily Shift Log Sheet (Model ER-01) & Fuel Voucher (Model FR-01) Modal */}
      <EquipmentShiftLogModal
        log={selectedShiftLog}
        isOpen={isShiftDocOpen}
        onClose={() => setIsShiftDocOpen(false)}
        allLogs={shiftLogs}
        onSelectLog={(l) => setSelectedShiftLog(l)}
        initialMode={shiftDocMode}
      />

      {/* Interactive Log Daily Shift Intake Modal */}
      <LogDailyShiftModal
        isOpen={isLogShiftModalOpen}
        onClose={() => setIsLogShiftModalOpen(false)}
        deployment={shiftModalDeployment}
        activeDeployments={activeDeploymentsList}
      />
    </div>
  );
}

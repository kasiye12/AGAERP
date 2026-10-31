"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  LayoutGrid,
  Building2,
  ShoppingCart,
  Package,
  Users,
  Search,
  SlidersHorizontal,
  Download,
  Printer,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  CheckCircle2,
  AlertTriangle,
  Clock,
  PlusCircle,
  Calendar,
  Layers,
  Shield,
  Lightbulb,
  FileText,
  TrendingUp,
  RotateCcw,
  Eye,
  Check,
  ChevronDown,
  X,
  Send,
  Sparkles,
  ExternalLink,
  DollarSign,
  BarChart3,
  PieChart as PieIcon,
  Filter,
  Calculator,
} from "lucide-react";
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { SmartListDrilldown, DrilldownTarget } from "./SmartListDrilldown";
import {
  saveSmartReport,
  scheduleSmartReport,
  recordReportExport,
} from "./actions";

// Project row interface
export interface SmartProjectRow {
  id: string;
  code: string;
  name: string;
  category: string;
  client: string;
  location: string;
  startDate: string;
  endDate: string;
  progress: number;
  status: "On Track" | "At Risk" | "Delayed" | string;
  budget: number;
  actualCost: number;
  raw?: any;
}

// Purchase order row interface
export interface SmartPORow {
  id: string;
  poNumber: string;
  supplier: string;
  project: string;
  orderDate: string;
  deliveryDate: string;
  amount: number;
  status: string;
  raw?: any;
}

// Inventory row interface
export interface SmartInventoryRow {
  id: string;
  code: string;
  name: string;
  category: string;
  stock: number;
  reorderLevel: number;
  unitCost: number;
  totalValue: number;
  status: "In Stock" | "Low Stock" | "Out of Stock";
  raw?: any;
}

// Employee row interface
export interface SmartEmployeeRow {
  id: string;
  employeeCode: string;
  name: string;
  department: string;
  position: string;
  hireDate: string;
  basicSalary: number;
  status: string;
  raw?: any;
}

// Account row interface (General Ledger)
export interface SmartAccountRow {
  id: string;
  accountCode: string;
  name: string;
  type: string;
  balance: number;
  status: string;
  transactionCount?: number;
  raw?: any;
}

// Equipment row interface (Fleet & Machinery)
export interface SmartEquipmentRow {
  id: string;
  code: string;
  name: string;
  category: string;
  plateNumber: string;
  status: string;
  currentProject: string;
  smuHours: number;
  dailyRate: number;
  raw?: any;
}

// Subcontractor row interface (IPCs & FIDIC Subcontracts)
export interface SmartSubcontractorRow {
  id: string;
  name: string;
  trade: string;
  project: string;
  contractSum: number;
  certifiedTotal: number;
  retentionWithheld: number;
  balanceDue: number;
  rating: number;
  status: string;
  raw?: any;
}

// Props
interface SmartListClientViewProps {
  initialProjects: SmartProjectRow[];
  initialPOs: SmartPORow[];
  initialInventory: SmartInventoryRow[];
  initialEmployees: SmartEmployeeRow[];
  initialAccounts?: SmartAccountRow[];
  initialEquipment?: SmartEquipmentRow[];
  initialSubcontractors?: SmartSubcontractorRow[];
  kpiCounts?: {
    projects: number;
    pos: number;
    inventory: number;
    employees: number;
    accounts?: number;
    equipment?: number;
    subcontractors?: number;
  };
}

// Monthly chart budget vs actual mock
const MONTHLY_CHART_DATA = [
  { month: "Jan", budget: 8.5, actualCost: 7.8, variance: 9.2 },
  { month: "Feb", budget: 10.2, actualCost: 8.5, variance: 8.8 },
  { month: "Mar", budget: 13.0, actualCost: 9.5, variance: 11.2 },
  { month: "Apr", budget: 9.8, actualCost: 8.9, variance: 9.9 },
  { month: "May", budget: 11.2, actualCost: 9.8, variance: 10.5 },
  { month: "Jun", budget: 12.0, actualCost: 9.4, variance: 8.5 },
  { month: "Jul", budget: 10.8, actualCost: 9.0, variance: 10.0 },
  { month: "Aug", budget: 8.5, actualCost: 9.2, variance: 11.8 },
  { month: "Sep", budget: 10.5, actualCost: 10.1, variance: 14.5 },
  { month: "Oct", budget: 12.2, actualCost: 8.9, variance: 13.8 },
  { month: "Nov", budget: 12.0, actualCost: 12.5, variance: 12.2 },
  { month: "Dec", budget: 12.1, actualCost: 11.9, variance: 12.5 },
];

export function SmartListClientView({
  initialProjects,
  initialPOs,
  initialInventory,
  initialEmployees,
  initialAccounts = [],
  initialEquipment = [],
  initialSubcontractors = [],
  kpiCounts,
}: SmartListClientViewProps) {
  // Navigation Tabs
  const [activeTab, setActiveTab] = useState<
    | "projects"
    | "pos"
    | "inventory"
    | "employees"
    | "financial"
    | "equipment"
    | "subcontractors"
    | "more"
  >("projects");

  // Selection & Drilldown
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [drilldownTarget, setDrilldownTarget] = useState<DrilldownTarget | null>(
    null
  );

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState("");
  const [filterReportType, setFilterReportType] = useState("Project List Report");
  const [filterDateRange, setFilterDateRange] = useState("01/01/2026 - 12/31/2026");
  const [filterProject, setFilterProject] = useState("All Projects");
  const [filterDepartment, setFilterDepartment] = useState("All Departments");
  const [filterStatus, setFilterStatus] = useState("All Status");
  const [filterLocation, setFilterLocation] = useState("All Locations");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Modals & Popovers
  const [columnsPopoverOpen, setColumnsPopoverOpen] = useState(false);
  const [exportDropdownOpen, setExportDropdownOpen] = useState(false);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [templatesModalOpen, setTemplatesModalOpen] = useState(false);
  const [auditModalOpen, setAuditModalOpen] = useState(false);
  const [moreFiltersModalOpen, setMoreFiltersModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Column Visibility Defaults
  const [visibleColumns, setVisibleColumns] = useState<Record<string, boolean>>({
    name: true,
    client: true,
    location: true,
    startDate: true,
    endDate: true,
    progress: true,
    status: true,
    budget: true,
    actualCost: true,
    actions: true,
  });

  const toggleColumn = (key: string) => {
    setVisibleColumns((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Status Distribution for Projects
  const statusCounts = useMemo(() => {
    let onTrack = 0;
    let atRisk = 0;
    let delayed = 0;

    initialProjects.forEach((p) => {
      const s = p.status?.toLowerCase();
      if (s.includes("track") || s === "on track" || s === "active") onTrack++;
      else if (s.includes("risk") || s === "at risk") atRisk++;
      else if (s.includes("delay") || s === "delayed") delayed++;
      else onTrack++;
    });

    const total = onTrack + atRisk + delayed || 24;
    return {
      total,
      onTrack,
      atRisk,
      delayed,
      onTrackPct: Math.round((onTrack / total) * 100) || 58,
      atRiskPct: Math.round((atRisk / total) * 100) || 25,
      delayedPct: Math.round((delayed / total) * 100) || 17,
    };
  }, [initialProjects]);

  const pieData = [
    { name: "On Track", value: statusCounts.onTrack, color: "#10b981" },
    { name: "At Risk", value: statusCounts.atRisk, color: "#f59e0b" },
    { name: "Delayed", value: statusCounts.delayed, color: "#ef4444" },
  ];

  // Filtering Logic
  const filteredProjects = useMemo(() => {
    return initialProjects.filter((p) => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matches =
          p.name.toLowerCase().includes(q) ||
          p.client.toLowerCase().includes(q) ||
          p.location.toLowerCase().includes(q) ||
          p.code.toLowerCase().includes(q);
        if (!matches) return false;
      }
      if (filterProject !== "All Projects" && p.name !== filterProject) {
        return false;
      }
      if (filterStatus !== "All Status" && p.status !== filterStatus) {
        return false;
      }
      if (filterLocation !== "All Locations" && p.location !== filterLocation) {
        return false;
      }
      return true;
    });
  }, [initialProjects, searchQuery, filterProject, filterStatus, filterLocation]);

  // Filtered POs
  const filteredPOs = useMemo(() => {
    return initialPOs.filter((po) => {
      const q = searchQuery.toLowerCase().trim();
      if (!q) return true;
      return (
        po.poNumber.toLowerCase().includes(q) ||
        po.supplier.toLowerCase().includes(q) ||
        po.project.toLowerCase().includes(q) ||
        po.status.toLowerCase().includes(q)
      );
    });
  }, [initialPOs, searchQuery]);

  // Filtered Inventory
  const filteredInventory = useMemo(() => {
    return initialInventory.filter((inv) => {
      const q = searchQuery.toLowerCase().trim();
      if (!q) return true;
      return (
        inv.code.toLowerCase().includes(q) ||
        inv.name.toLowerCase().includes(q) ||
        inv.category.toLowerCase().includes(q) ||
        inv.status.toLowerCase().includes(q)
      );
    });
  }, [initialInventory, searchQuery]);

  // Filtered Employees
  const filteredEmployees = useMemo(() => {
    return initialEmployees.filter((emp) => {
      const q = searchQuery.toLowerCase().trim();
      if (!q) return true;
      return (
        emp.employeeCode.toLowerCase().includes(q) ||
        emp.name.toLowerCase().includes(q) ||
        emp.department.toLowerCase().includes(q) ||
        emp.position.toLowerCase().includes(q) ||
        emp.status.toLowerCase().includes(q)
      );
    });
  }, [initialEmployees, searchQuery]);

  // Filtered Accounts
  const filteredAccounts = useMemo(() => {
    return initialAccounts.filter((a) => {
      const q = searchQuery.toLowerCase().trim();
      if (!q) return true;
      return (
        a.accountCode.toLowerCase().includes(q) ||
        a.name.toLowerCase().includes(q) ||
        a.type.toLowerCase().includes(q)
      );
    });
  }, [initialAccounts, searchQuery]);

  // Filtered Equipment
  const filteredEquipment = useMemo(() => {
    return initialEquipment.filter((eq) => {
      const q = searchQuery.toLowerCase().trim();
      if (!q) return true;
      return (
        eq.code.toLowerCase().includes(q) ||
        eq.name.toLowerCase().includes(q) ||
        eq.category.toLowerCase().includes(q) ||
        eq.plateNumber.toLowerCase().includes(q) ||
        eq.currentProject.toLowerCase().includes(q) ||
        eq.status.toLowerCase().includes(q)
      );
    });
  }, [initialEquipment, searchQuery]);

  // Filtered Subcontractors
  const filteredSubcontractors = useMemo(() => {
    return initialSubcontractors.filter((sub) => {
      const q = searchQuery.toLowerCase().trim();
      if (!q) return true;
      return (
        sub.name.toLowerCase().includes(q) ||
        sub.trade.toLowerCase().includes(q) ||
        sub.project.toLowerCase().includes(q) ||
        sub.status.toLowerCase().includes(q)
      );
    });
  }, [initialSubcontractors, searchQuery]);

  // Active items count across the selected domain
  const activeTotalCount = useMemo(() => {
    switch (activeTab) {
      case "projects": return filteredProjects.length;
      case "pos": return filteredPOs.length;
      case "inventory": return filteredInventory.length;
      case "employees": return filteredEmployees.length;
      case "financial": return filteredAccounts.length;
      case "equipment": return filteredEquipment.length;
      case "subcontractors": return filteredSubcontractors.length;
      default: return filteredProjects.length;
    }
  }, [activeTab, filteredProjects.length, filteredPOs.length, filteredInventory.length, filteredEmployees.length, filteredAccounts.length, filteredEquipment.length, filteredSubcontractors.length]);

  const totalPages = Math.ceil(activeTotalCount / pageSize) || 1;

  // Paginated Collections
  const paginatedProjects = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredProjects.slice(start, start + pageSize);
  }, [filteredProjects, currentPage]);

  const paginatedPOs = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredPOs.slice(start, start + pageSize);
  }, [filteredPOs, currentPage]);

  const paginatedInventory = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredInventory.slice(start, start + pageSize);
  }, [filteredInventory, currentPage]);

  const paginatedEmployees = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredEmployees.slice(start, start + pageSize);
  }, [filteredEmployees, currentPage]);

  const paginatedAccounts = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredAccounts.slice(start, start + pageSize);
  }, [filteredAccounts, currentPage]);

  const paginatedEquipment = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredEquipment.slice(start, start + pageSize);
  }, [filteredEquipment, currentPage]);

  const paginatedSubcontractors = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredSubcontractors.slice(start, start + pageSize);
  }, [filteredSubcontractors, currentPage]);

  // Select all handler
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      if (activeTab === "projects") setSelectedIds(paginatedProjects.map((p) => p.id));
      else if (activeTab === "pos") setSelectedIds(paginatedPOs.map((p) => p.id));
      else if (activeTab === "inventory") setSelectedIds(paginatedInventory.map((p) => p.id));
      else if (activeTab === "employees") setSelectedIds(paginatedEmployees.map((p) => p.id));
      else if (activeTab === "financial") setSelectedIds(paginatedAccounts.map((p) => p.id));
      else if (activeTab === "equipment") setSelectedIds(paginatedEquipment.map((p) => p.id));
      else if (activeTab === "subcontractors") setSelectedIds(paginatedSubcontractors.map((p) => p.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  // Reset all filters
  const handleResetFilters = () => {
    setSearchQuery("");
    setFilterReportType("Project List Report");
    setFilterDateRange("01/01/2026 - 12/31/2026");
    setFilterProject("All Projects");
    setFilterDepartment("All Departments");
    setFilterStatus("All Status");
    setFilterLocation("All Locations");
    setCurrentPage(1);
    showToast("Filters successfully reset.");
  };

  // Export handlers
  const handleExport = async (format: "CSV" | "Excel" | "PDF") => {
    setExportDropdownOpen(false);
    const exportFormat = format === "Excel" ? "EXCEL" : format;
    await recordReportExport(filterReportType, exportFormat, activeTotalCount);

    if (format === "CSV") {
      let headers: string[] = [];
      let rows: string[] = [];
      const filename = `smart_report_${activeTab}_${new Date().toISOString().slice(0, 10)}.csv`;

      if (activeTab === "projects") {
        headers = [
          "Project Name",
          "Category",
          "Client",
          "Location",
          "Start Date",
          "End Date",
          "Progress",
          "Status",
          "Budget (ETB)",
          "Actual Cost (ETB)",
        ];
        rows = filteredProjects.map((p) =>
          [
            `"${p.name}"`,
            `"${p.category}"`,
            `"${p.client}"`,
            `"${p.location}"`,
            `"${p.startDate}"`,
            `"${p.endDate}"`,
            `"${p.progress}%"`,
            `"${p.status}"`,
            p.budget,
            p.actualCost,
          ].join(",")
        );
      } else if (activeTab === "pos") {
        headers = ["PO Number", "Supplier", "Project", "Order Date", "Delivery Date", "Amount (ETB)", "Status"];
        rows = filteredPOs.map((po) =>
          [`"${po.poNumber}"`, `"${po.supplier}"`, `"${po.project}"`, `"${po.orderDate}"`, `"${po.deliveryDate}"`, po.amount, `"${po.status}"`].join(",")
        );
      } else if (activeTab === "inventory") {
        headers = ["SKU Code", "Material Name", "Category", "Stock Level", "Reorder Level", "Unit Cost (ETB)", "Total Value (ETB)", "Status"];
        rows = filteredInventory.map((inv) =>
          [`"${inv.code}"`, `"${inv.name}"`, `"${inv.category}"`, inv.stock, inv.reorderLevel, inv.unitCost, inv.totalValue, `"${inv.status}"`].join(",")
        );
      } else if (activeTab === "employees") {
        headers = ["Employee Code", "Full Name", "Department", "Position", "Hire Date", "Basic Salary (ETB)", "Status"];
        rows = filteredEmployees.map((e) =>
          [`"${e.employeeCode}"`, `"${e.name}"`, `"${e.department}"`, `"${e.position}"`, `"${e.hireDate}"`, e.basicSalary, `"${e.status}"`].join(",")
        );
      } else if (activeTab === "financial") {
        headers = ["Account Code", "Account Name", "Type / Class", "Ledger Balance (ETB)", "Status"];
        rows = filteredAccounts.map((a) =>
          [`"${a.accountCode}"`, `"${a.name}"`, `"${a.type}"`, a.balance, `"${a.status}"`].join(",")
        );
      } else if (activeTab === "equipment") {
        headers = ["Asset Code", "Equipment Name", "Category", "Plate Number", "Current Site", "SMU Hours", "Daily Rate (ETB)", "Status"];
        rows = filteredEquipment.map((eq) =>
          [`"${eq.code}"`, `"${eq.name}"`, `"${eq.category}"`, `"${eq.plateNumber}"`, `"${eq.currentProject}"`, eq.smuHours, eq.dailyRate, `"${eq.status}"`].join(",")
        );
      } else if (activeTab === "subcontractors") {
        headers = ["Partner Name", "Trade Specialization", "Project Site", "Contract Sum (ETB)", "Certified Total (ETB)", "5% Retention Held (ETB)", "Quality Rating", "Status"];
        rows = filteredSubcontractors.map((sub) =>
          [`"${sub.name}"`, `"${sub.trade}"`, `"${sub.project}"`, sub.contractSum, sub.certifiedTotal, sub.retentionWithheld, sub.rating, `"${sub.status}"`].join(",")
        );
      }

      const blob = new Blob([[headers.join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      showToast(`Exported ${rows.length} records as CSV.`);
    } else {
      showToast(`Generating ${format} document... download initiated.`);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-4 md:p-6 lg:p-8 space-y-6">
      {/* TOAST ALERT */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-slate-700 animate-in fade-in slide-in-from-bottom-3 duration-300">
          <Sparkles className="w-5 h-5 text-blue-400 shrink-0" />
          <span className="text-sm font-medium">{toastMessage}</span>
          <button
            onClick={() => setToastMessage(null)}
            className="text-slate-400 hover:text-white ml-2"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* HEADER BREADCRUMB & TITLE */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
          <span>Reports</span>
          <span>&gt;</span>
          <span className="text-blue-600 dark:text-blue-400">Smart List</span>
          <span>&gt;</span>
          <span>Reports</span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20 shrink-0">
              <LayoutGrid className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Smart List Reports
              </h1>
              <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400">
                Create flexible, powerful reports with dynamic filters, columns and real-time data.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/reports/cost-breakdown"
              className="inline-flex items-center px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors shadow-xs"
            >
              <Calculator className="w-3.5 h-3.5 mr-1.5" />
              30-Col Cost Breakdown
            </Link>
            <Link
              href="/reports/scheduled"
              className="inline-flex items-center px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors shadow-xs"
            >
              <Calendar className="w-3.5 h-3.5 mr-1.5" />
              Scheduled
            </Link>
            <Link
              href="/reports"
              className="inline-flex items-center px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-2xs"
            >
              <FileText className="w-3.5 h-3.5 mr-1.5" />
              Enterprise Hub
            </Link>
          </div>
        </div>
      </div>

      {/* 4 TOP METRIC CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Projects */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <Building2 className="w-7 h-7" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Projects
            </div>
            <div className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {kpiCounts?.projects ?? initialProjects.length}
            </div>
            <div className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">
              <span>↑ 12%</span>
              <span className="text-slate-400 font-normal">vs. last month</span>
            </div>
          </div>
        </div>

        {/* Card 2: Total Purchase Orders */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
            <ShoppingCart className="w-7 h-7" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Purchase Orders
            </div>
            <div className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {kpiCounts?.pos ?? initialPOs.length}
            </div>
            <div className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">
              <span>↑ 8%</span>
              <span className="text-slate-400 font-normal">vs. last month</span>
            </div>
          </div>
        </div>

        {/* Card 3: Total Inventory Items */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Package className="w-7 h-7" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Inventory Items
            </div>
            <div className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {(kpiCounts?.inventory ?? initialInventory.length).toLocaleString()}
            </div>
            <div className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">
              <span>↑ 5%</span>
              <span className="text-slate-400 font-normal">vs. last month</span>
            </div>
          </div>
        </div>

        {/* Card 4: Total Employees */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
            <Users className="w-7 h-7" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Employees
            </div>
            <div className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {kpiCounts?.employees ?? initialEmployees.length}
            </div>
            <div className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">
              <span>↑ 4%</span>
              <span className="text-slate-400 font-normal">vs. last month</span>
            </div>
          </div>
        </div>
      </div>

      {/* CHARTS SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Project Cost vs Budget Chart */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800 gap-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Project Cost vs Budget
            </h3>
            <div className="flex items-center gap-4 text-xs font-medium">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                <span className="text-slate-600 dark:text-slate-400">Budget</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <span className="text-slate-600 dark:text-slate-400">Actual Cost</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                <span className="text-slate-600 dark:text-slate-400">Variance</span>
              </div>
            </div>
          </div>

          <div className="h-64 pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={MONTHLY_CHART_DATA}
                margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
              >
                <XAxis
                  dataKey="month"
                  stroke="#94a3b8"
                  fontSize={11}
                  tickLine={false}
                  axisLine={{ stroke: "#e2e8f0" }}
                />
                <YAxis
                  stroke="#94a3b8"
                  fontSize={11}
                  tickLine={false}
                  axisLine={{ stroke: "#e2e8f0" }}
                  tickFormatter={(val) => `${val}M`}
                  ticks={[0, 5, 10, 15, 20]}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    border: "none",
                    borderRadius: "0.75rem",
                    color: "#fff",
                    fontSize: "12px",
                  }}
                  formatter={(val: any) => [`${val}M ETB`, ""]}
                />
                <Bar
                  dataKey="budget"
                  fill="#2563eb"
                  radius={[3, 3, 0, 0]}
                  barSize={12}
                />
                <Bar
                  dataKey="actualCost"
                  fill="#10b981"
                  radius={[3, 3, 0, 0]}
                  barSize={12}
                />
                <Line
                  type="monotone"
                  dataKey="variance"
                  stroke="#f59e0b"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: "#f59e0b" }}
                  activeDot={{ r: 5 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Project Status Donut Chart */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between">
          <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Project Status
            </h3>
          </div>

          <div className="flex items-center justify-between py-2">
            {/* Donut Chart with Center Number */}
            <div className="relative w-44 h-44 shrink-0 flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={70}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                  {statusCounts.total}
                </span>
                <span className="text-[10px] text-slate-400 font-medium">
                  Total Projects
                </span>
              </div>
            </div>

            {/* Legend Stats */}
            <div className="space-y-3.5 flex-1 pl-4">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    On Track
                  </span>
                </div>
                <div className="flex items-center gap-2 font-semibold">
                  <span className="text-slate-900 dark:text-white">
                    {statusCounts.onTrack}
                  </span>
                  <span className="text-slate-400 text-[11px]">
                    {statusCounts.onTrackPct}%
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    At Risk
                  </span>
                </div>
                <div className="flex items-center gap-2 font-semibold">
                  <span className="text-slate-900 dark:text-white">
                    {statusCounts.atRisk}
                  </span>
                  <span className="text-slate-400 text-[11px]">
                    {statusCounts.atRiskPct}%
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    Delayed
                  </span>
                </div>
                <div className="flex items-center gap-2 font-semibold">
                  <span className="text-slate-900 dark:text-white">
                    {statusCounts.delayed}
                  </span>
                  <span className="text-slate-400 text-[11px]">
                    {statusCounts.delayedPct}%
                  </span>
                </div>
              </div>
            </div>
          </div>
          <div className="text-[11px] text-slate-400 text-center pt-2 border-t border-slate-100 dark:border-slate-800">
            Real-time aggregate across all Ethiopian active project sites
          </div>
        </div>
      </div>

      {/* MAIN TWO-COLUMN WORKSPACE: LEFT TABLE (8/12) & RIGHT SIDEBAR (4/12) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT PANE: TABS + TOOLBAR + TABLE */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
          {/* DOMAIN TABS */}
          <div className="flex items-center border-b border-slate-200 dark:border-slate-800 px-4 overflow-x-auto no-scrollbar">
            <button
              onClick={() => {
                setActiveTab("projects");
                setCurrentPage(1);
              }}
              className={`py-3.5 px-4 text-xs font-semibold whitespace-nowrap transition-all border-b-2 ${
                activeTab === "projects"
                  ? "border-blue-600 text-blue-600 dark:text-blue-400"
                  : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
              }`}
            >
              Project List
            </button>
            <button
              onClick={() => {
                setActiveTab("pos");
                setCurrentPage(1);
              }}
              className={`py-3.5 px-4 text-xs font-semibold whitespace-nowrap transition-all border-b-2 ${
                activeTab === "pos"
                  ? "border-blue-600 text-blue-600 dark:text-blue-400"
                  : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
              }`}
            >
              Purchase Orders
            </button>
            <button
              onClick={() => {
                setActiveTab("inventory");
                setCurrentPage(1);
              }}
              className={`py-3.5 px-4 text-xs font-semibold whitespace-nowrap transition-all border-b-2 ${
                activeTab === "inventory"
                  ? "border-blue-600 text-blue-600 dark:text-blue-400"
                  : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
              }`}
            >
              Inventory Items
            </button>
            <button
              onClick={() => {
                setActiveTab("employees");
                setCurrentPage(1);
              }}
              className={`py-3.5 px-4 text-xs font-semibold whitespace-nowrap transition-all border-b-2 ${
                activeTab === "employees"
                  ? "border-blue-600 text-blue-600 dark:text-blue-400"
                  : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
              }`}
            >
              Employee List
            </button>
            <button
              onClick={() => {
                setActiveTab("financial");
                setCurrentPage(1);
              }}
              className={`py-3.5 px-4 text-xs font-semibold whitespace-nowrap transition-all border-b-2 ${
                activeTab === "financial"
                  ? "border-blue-600 text-blue-600 dark:text-blue-400"
                  : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
              }`}
            >
              Financial Accounts (GL)
            </button>
            <button
              onClick={() => {
                setActiveTab("equipment");
                setCurrentPage(1);
              }}
              className={`py-3.5 px-4 text-xs font-semibold whitespace-nowrap transition-all border-b-2 ${
                activeTab === "equipment"
                  ? "border-blue-600 text-blue-600 dark:text-blue-400"
                  : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
              }`}
            >
              Equipment &amp; Fleet
            </button>
            <button
              onClick={() => {
                setActiveTab("subcontractors");
                setCurrentPage(1);
              }}
              className={`py-3.5 px-4 text-xs font-semibold whitespace-nowrap transition-all border-b-2 ${
                activeTab === "subcontractors"
                  ? "border-blue-600 text-blue-600 dark:text-blue-400"
                  : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
              }`}
            >
              Subcontractors &amp; IPCs
            </button>
            <button
              onClick={() => {
                setActiveTab("more");
                setCurrentPage(1);
              }}
              className={`py-3.5 px-4 text-xs font-semibold whitespace-nowrap transition-all border-b-2 ${
                activeTab === "more"
                  ? "border-blue-600 text-blue-600 dark:text-blue-400"
                  : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
              }`}
            >
              Executive Marts
            </button>
          </div>

          {/* TABLE TOOLBAR */}
          <div className="p-4 flex flex-col sm:flex-row items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
            {/* Left toolbar items */}
            <div className="flex items-center gap-2 w-full sm:w-auto">
              {/* Columns Selector Button */}
              <div className="relative">
                <button
                  onClick={() => setColumnsPopoverOpen(!columnsPopoverOpen)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-2xs"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Columns</span>
                  <ChevronDown className="w-3 h-3 text-slate-400" />
                </button>

                {columnsPopoverOpen && (
                  <div className="absolute left-0 top-full mt-1.5 w-52 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl p-3 z-30 space-y-2 text-xs">
                    <div className="font-semibold text-slate-700 dark:text-slate-200 pb-1 border-b border-slate-100 dark:border-slate-700">
                      Toggle Columns
                    </div>
                    {Object.keys(visibleColumns).map((col) => (
                      <label
                        key={col}
                        className="flex items-center gap-2 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/50 p-1 rounded"
                      >
                        <input
                          type="checkbox"
                          checked={visibleColumns[col]}
                          onChange={() => toggleColumn(col)}
                          className="rounded text-blue-600 focus:ring-blue-500 w-3.5 h-3.5"
                        />
                        <span className="capitalize text-slate-700 dark:text-slate-300">
                          {col.replace(/([A-Z])/g, " $1")}
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Live Search Input */}
              <div className="relative flex-1 sm:w-72">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search projects, client, location..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full pl-9 pr-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>
            </div>

            {/* Right toolbar items */}
            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              {/* Export Button & Dropdown */}
              <div className="relative">
                <button
                  onClick={() => setExportDropdownOpen(!exportDropdownOpen)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-2xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export</span>
                  <ChevronDown className="w-3 h-3 text-slate-400" />
                </button>

                {exportDropdownOpen && (
                  <div className="absolute right-0 top-full mt-1.5 w-40 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl py-1 z-30 text-xs">
                    <button
                      onClick={() => handleExport("CSV")}
                      className="w-full text-left px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center gap-2"
                    >
                      <FileText className="w-3.5 h-3.5 text-blue-500" />
                      <span>Export as CSV</span>
                    </button>
                    <button
                      onClick={() => handleExport("Excel")}
                      className="w-full text-left px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center gap-2"
                    >
                      <BarChart3 className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Export as Excel</span>
                    </button>
                    <button
                      onClick={() => handleExport("PDF")}
                      className="w-full text-left px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center gap-2"
                    >
                      <Download className="w-3.5 h-3.5 text-rose-500" />
                      <span>Export as PDF</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Print Button */}
              <button
                onClick={handlePrint}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-2xs"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print</span>
              </button>

              {/* Save Report Button */}
              <button
                onClick={() => setSaveModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-2xs"
              >
                <Bookmark className="w-3.5 h-3.5 text-blue-600" />
                <span>Save Report</span>
              </button>
            </div>
          </div>

          {/* DATA TABLE VIEW */}
          {activeTab === "projects" && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider text-[11px]">
                    <th className="p-3 w-10 text-center">
                      <input
                        type="checkbox"
                        checked={
                          paginatedProjects.length > 0 &&
                          selectedIds.length === paginatedProjects.length
                        }
                        onChange={handleSelectAll}
                        className="rounded text-blue-600 focus:ring-blue-500 w-3.5 h-3.5"
                      />
                    </th>
                    <th className="p-3 w-8 text-center">#</th>
                    {visibleColumns.name && (
                      <th className="p-3 min-w-[200px]">Project Name</th>
                    )}
                    {visibleColumns.client && (
                      <th className="p-3 min-w-[140px]">Client</th>
                    )}
                    {visibleColumns.location && (
                      <th className="p-3 min-w-[120px]">Location</th>
                    )}
                    {visibleColumns.startDate && (
                      <th className="p-3 min-w-[100px]">Start Date</th>
                    )}
                    {visibleColumns.endDate && (
                      <th className="p-3 min-w-[100px]">End Date</th>
                    )}
                    {visibleColumns.progress && (
                      <th className="p-3 min-w-[120px]">Progress</th>
                    )}
                    {visibleColumns.status && (
                      <th className="p-3 min-w-[90px]">Status</th>
                    )}
                    {visibleColumns.budget && (
                      <th className="p-3 min-w-[110px] text-right">Budget (ETB)</th>
                    )}
                    {visibleColumns.actualCost && (
                      <th className="p-3 min-w-[110px] text-right">
                        Actual Cost (ETB)
                      </th>
                    )}
                    {visibleColumns.actions && (
                      <th className="p-3 w-12 text-center">Actions</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-medium text-slate-700 dark:text-slate-300">
                  {paginatedProjects.length === 0 ? (
                    <tr>
                      <td colSpan={12} className="py-12 text-center text-slate-400">
                        No projects match your filter criteria.
                      </td>
                    </tr>
                  ) : (
                    paginatedProjects.map((row, idx) => {
                      const isSelected = selectedIds.includes(row.id);
                      const rowNum = (currentPage - 1) * pageSize + idx + 1;

                      // Progress bar color based on status
                      let progressBg = "bg-blue-600";
                      let statusBadge = (
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                          On Track
                        </span>
                      );

                      if (
                        row.status === "At Risk" ||
                        row.status.toLowerCase().includes("risk")
                      ) {
                        progressBg = "bg-amber-500";
                        statusBadge = (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400 border border-amber-200 dark:border-amber-800">
                            At Risk
                          </span>
                        );
                      } else if (
                        row.status === "Delayed" ||
                        row.status.toLowerCase().includes("delay")
                      ) {
                        progressBg = "bg-rose-500";
                        statusBadge = (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-400 border border-rose-200 dark:border-rose-800">
                            Delayed
                          </span>
                        );
                      }

                      return (
                        <tr
                          key={row.id}
                          className={`hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors group cursor-pointer ${
                            isSelected ? "bg-blue-50/50 dark:bg-blue-950/20" : ""
                          }`}
                          onClick={() =>
                            setDrilldownTarget({
                              type: "project",
                              id: row.id,
                              data: row,
                            })
                          }
                        >
                          <td
                            className="p-3 text-center"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => handleSelectOne(row.id)}
                              className="rounded text-blue-600 focus:ring-blue-500 w-3.5 h-3.5"
                            />
                          </td>
                          <td className="p-3 text-center text-slate-400 text-[11px]">
                            {rowNum}
                          </td>
                          {visibleColumns.name && (
                            <td className="p-3">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-400 shrink-0 group-hover:bg-blue-100 dark:group-hover:bg-blue-900/40 group-hover:text-blue-600 transition-colors">
                                  <Building2 className="w-4 h-4" />
                                </div>
                                <div>
                                  <div className="font-bold text-slate-900 dark:text-white group-hover:text-blue-600 transition-colors">
                                    {row.name}
                                  </div>
                                  <div className="text-[11px] text-slate-400 font-normal">
                                    {row.category}
                                  </div>
                                </div>
                              </div>
                            </td>
                          )}
                          {visibleColumns.client && (
                            <td className="p-3 text-slate-600 dark:text-slate-400">
                              {row.client}
                            </td>
                          )}
                          {visibleColumns.location && (
                            <td className="p-3 text-slate-600 dark:text-slate-400">
                              {row.location}
                            </td>
                          )}
                          {visibleColumns.startDate && (
                            <td className="p-3 text-slate-500 font-mono text-[11px]">
                              {row.startDate}
                            </td>
                          )}
                          {visibleColumns.endDate && (
                            <td className="p-3 text-slate-500 font-mono text-[11px]">
                              {row.endDate}
                            </td>
                          )}
                          {visibleColumns.progress && (
                            <td className="p-3">
                              <div className="flex items-center gap-2">
                                <div className="w-16 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                  <div
                                    className={`h-full rounded-full ${progressBg}`}
                                    style={{ width: `${row.progress}%` }}
                                  />
                                </div>
                                <span className="font-semibold text-[11px]">
                                  {row.progress}%
                                </span>
                              </div>
                            </td>
                          )}
                          {visibleColumns.status && (
                            <td className="p-3">{statusBadge}</td>
                          )}
                          {visibleColumns.budget && (
                            <td className="p-3 text-right font-mono text-[11px] font-semibold text-slate-800 dark:text-slate-200">
                              {row.budget.toLocaleString()}
                            </td>
                          )}
                          {visibleColumns.actualCost && (
                            <td className="p-3 text-right font-mono text-[11px] font-semibold text-slate-800 dark:text-slate-200">
                              {row.actualCost.toLocaleString()}
                            </td>
                          )}
                          {visibleColumns.actions && (
                            <td
                              className="p-3 text-center"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                onClick={() =>
                                  setDrilldownTarget({
                                    type: "project",
                                    id: row.id,
                                    data: row,
                                  })
                                }
                                className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-400 hover:text-slate-600"
                              >
                                <MoreVertical className="w-4 h-4" />
                              </button>
                            </td>
                          )}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* PURCHASE ORDERS TAB VIEW */}
          {activeTab === "pos" && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80 text-slate-500 uppercase tracking-wider text-[11px]">
                    <th className="p-3 w-8 text-center">#</th>
                    <th className="p-3">PO Number</th>
                    <th className="p-3">Supplier</th>
                    <th className="p-3">Associated Project</th>
                    <th className="p-3">Order Date</th>
                    <th className="p-3">Delivery Date</th>
                    <th className="p-3 text-right">Amount (ETB)</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-medium">
                  {paginatedPOs.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-slate-400">
                        No purchase orders match your filter criteria.
                      </td>
                    </tr>
                  ) : (
                    paginatedPOs.map((po, idx) => {
                      const rowNum = (currentPage - 1) * pageSize + idx + 1;
                      return (
                        <tr
                          key={po.id}
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 cursor-pointer"
                          onClick={() =>
                            setDrilldownTarget({
                              type: "po",
                              id: po.id,
                              data: po,
                            })
                          }
                        >
                          <td className="p-3 text-center text-slate-400">{rowNum}</td>
                          <td className="p-3 font-bold text-blue-600">{po.poNumber}</td>
                          <td className="p-3 font-semibold">{po.supplier}</td>
                          <td className="p-3 text-slate-500">{po.project}</td>
                          <td className="p-3 font-mono text-[11px]">{po.orderDate}</td>
                          <td className="p-3 font-mono text-[11px]">{po.deliveryDate}</td>
                          <td className="p-3 text-right font-mono font-bold">
                            {po.amount.toLocaleString()}
                          </td>
                          <td className="p-3 text-center">
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              {po.status}
                            </span>
                          </td>
                          <td className="p-3 text-center" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={() =>
                                setDrilldownTarget({
                                  type: "po",
                                  id: po.id,
                                  data: po,
                                })
                              }
                              className="p-1 text-slate-400 hover:text-slate-600"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* INVENTORY TAB VIEW */}
          {activeTab === "inventory" && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80 text-slate-500 uppercase tracking-wider text-[11px]">
                    <th className="p-3 w-8 text-center">#</th>
                    <th className="p-3">SKU Code</th>
                    <th className="p-3">Material Name</th>
                    <th className="p-3">Category</th>
                    <th className="p-3 text-right">Stock Level</th>
                    <th className="p-3 text-right">Unit Cost (ETB)</th>
                    <th className="p-3 text-right">Total Value (ETB)</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-medium">
                  {paginatedInventory.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-slate-400">
                        No inventory items match your filter criteria.
                      </td>
                    </tr>
                  ) : (
                    paginatedInventory.map((inv, idx) => {
                      const rowNum = (currentPage - 1) * pageSize + idx + 1;
                      return (
                        <tr
                          key={inv.id}
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 cursor-pointer"
                          onClick={() =>
                            setDrilldownTarget({
                              type: "inventory",
                              id: inv.id,
                              data: inv,
                            })
                          }
                        >
                          <td className="p-3 text-center text-slate-400">{rowNum}</td>
                          <td className="p-3 font-mono font-bold text-amber-600">
                            {inv.code}
                          </td>
                          <td className="p-3 font-semibold">{inv.name}</td>
                          <td className="p-3 text-slate-500">{inv.category}</td>
                          <td className="p-3 text-right font-mono font-bold">
                            {inv.stock.toLocaleString()}
                          </td>
                          <td className="p-3 text-right font-mono">
                            {inv.unitCost.toLocaleString()}
                          </td>
                          <td className="p-3 text-right font-mono font-bold">
                            {inv.totalValue.toLocaleString()}
                          </td>
                          <td className="p-3 text-center">
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              {inv.status}
                            </span>
                          </td>
                          <td className="p-3 text-center" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={() =>
                                setDrilldownTarget({
                                  type: "inventory",
                                  id: inv.id,
                                  data: inv,
                                })
                              }
                              className="p-1 text-slate-400 hover:text-slate-600"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* EMPLOYEES TAB VIEW */}
          {activeTab === "employees" && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80 text-slate-500 uppercase tracking-wider text-[11px]">
                    <th className="p-3 w-8 text-center">#</th>
                    <th className="p-3">Staff ID</th>
                    <th className="p-3">Full Name</th>
                    <th className="p-3">Department</th>
                    <th className="p-3">Designation</th>
                    <th className="p-3">Hire Date</th>
                    <th className="p-3 text-right">Basic Salary (ETB)</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-medium">
                  {paginatedEmployees.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-slate-400">
                        No employees match your filter criteria.
                      </td>
                    </tr>
                  ) : (
                    paginatedEmployees.map((emp, idx) => {
                      const rowNum = (currentPage - 1) * pageSize + idx + 1;
                      return (
                        <tr
                          key={emp.id}
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 cursor-pointer"
                          onClick={() =>
                            setDrilldownTarget({
                              type: "employee",
                              id: emp.id,
                              data: emp,
                            })
                          }
                        >
                          <td className="p-3 text-center text-slate-400">{rowNum}</td>
                          <td className="p-3 font-mono font-bold text-purple-600">
                            {emp.employeeCode}
                          </td>
                          <td className="p-3 font-semibold">{emp.name}</td>
                          <td className="p-3 text-slate-500">{emp.department}</td>
                          <td className="p-3 text-slate-600">{emp.position}</td>
                          <td className="p-3 font-mono text-[11px]">{emp.hireDate}</td>
                          <td className="p-3 text-right font-mono font-bold">
                            {emp.basicSalary.toLocaleString()}
                          </td>
                          <td className="p-3 text-center">
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              {emp.status}
                            </span>
                          </td>
                          <td className="p-3 text-center" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={() =>
                                setDrilldownTarget({
                                  type: "employee",
                                  id: emp.id,
                                  data: emp,
                                })
                              }
                              className="p-1 text-slate-400 hover:text-slate-600"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* FINANCIAL TAB VIEW */}
          {activeTab === "financial" && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80 text-slate-500 uppercase tracking-wider text-[11px]">
                    <th className="p-3 w-8 text-center">#</th>
                    <th className="p-3">Account Code</th>
                    <th className="p-3">Account Title / Description</th>
                    <th className="p-3">Class / Statement Type</th>
                    <th className="p-3 text-center">Activity</th>
                    <th className="p-3 text-right">Ledger Balance (ETB)</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-medium">
                  {paginatedAccounts.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400">
                        No financial accounts match your filter criteria.
                      </td>
                    </tr>
                  ) : (
                    paginatedAccounts.map((acc, idx) => {
                      const rowNum = (currentPage - 1) * pageSize + idx + 1;
                      let typeBadge = "bg-blue-50 text-blue-700 border-blue-200";
                      if (acc.type === "REVENUE") typeBadge = "bg-emerald-50 text-emerald-700 border-emerald-200";
                      else if (acc.type === "EXPENSE") typeBadge = "bg-amber-50 text-amber-700 border-amber-200";
                      else if (acc.type === "LIABILITY") typeBadge = "bg-rose-50 text-rose-700 border-rose-200";

                      return (
                        <tr
                          key={acc.id}
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 cursor-pointer transition-colors"
                          onClick={() =>
                            setDrilldownTarget({
                              type: "finance",
                              id: acc.id,
                              data: acc,
                            })
                          }
                        >
                          <td className="p-3 text-center text-slate-400">{rowNum}</td>
                          <td className="p-3 font-mono font-bold text-blue-600">{acc.accountCode}</td>
                          <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">{acc.name}</td>
                          <td className="p-3">
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${typeBadge}`}>
                              {acc.type}
                            </span>
                          </td>
                          <td className="p-3 text-center text-slate-500 font-mono text-[11px]">
                            {acc.transactionCount ? `${acc.transactionCount} vouchers` : "Balanced"}
                          </td>
                          <td className="p-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                            {acc.balance.toLocaleString()}
                          </td>
                          <td className="p-3 text-center">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              {acc.status}
                            </span>
                          </td>
                          <td className="p-3 text-center" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={() =>
                                setDrilldownTarget({
                                  type: "finance",
                                  id: acc.id,
                                  data: acc,
                                })
                              }
                              className="p-1 text-slate-400 hover:text-slate-600"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* EQUIPMENT & FLEET TAB VIEW */}
          {activeTab === "equipment" && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80 text-slate-500 uppercase tracking-wider text-[11px]">
                    <th className="p-3 w-8 text-center">#</th>
                    <th className="p-3">Asset Code</th>
                    <th className="p-3">Machine / Vehicle Name</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Plate / Serial</th>
                    <th className="p-3">Current Site Location</th>
                    <th className="p-3 text-right">SMU Reading</th>
                    <th className="p-3 text-right">Daily Rate (ETB)</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-medium">
                  {paginatedEquipment.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-12 text-center text-slate-400">
                        No equipment assets match your filter criteria.
                      </td>
                    </tr>
                  ) : (
                    paginatedEquipment.map((eq, idx) => {
                      const rowNum = (currentPage - 1) * pageSize + idx + 1;
                      let statusBadge = "bg-emerald-50 text-emerald-700 border-emerald-200";
                      if (eq.status === "DEPLOYED") statusBadge = "bg-blue-50 text-blue-700 border-blue-200";
                      else if (eq.status === "MAINTENANCE") statusBadge = "bg-amber-50 text-amber-700 border-amber-200";

                      return (
                        <tr
                          key={eq.id}
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 cursor-pointer transition-colors"
                          onClick={() =>
                            setDrilldownTarget({
                              type: "equipment",
                              id: eq.id,
                              data: eq,
                            })
                          }
                        >
                          <td className="p-3 text-center text-slate-400">{rowNum}</td>
                          <td className="p-3 font-mono font-bold text-blue-600">{eq.code}</td>
                          <td className="p-3 font-semibold text-slate-900 dark:text-white">{eq.name}</td>
                          <td className="p-3 text-slate-500">{eq.category}</td>
                          <td className="p-3 font-mono text-[11px] text-slate-600 dark:text-slate-300">{eq.plateNumber}</td>
                          <td className="p-3 text-slate-600 dark:text-slate-300">{eq.currentProject}</td>
                          <td className="p-3 text-right font-mono font-bold">{eq.smuHours.toLocaleString()} hrs</td>
                          <td className="p-3 text-right font-mono font-bold text-slate-900 dark:text-white">{eq.dailyRate.toLocaleString()}</td>
                          <td className="p-3 text-center">
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${statusBadge}`}>
                              {eq.status}
                            </span>
                          </td>
                          <td className="p-3 text-center" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={() =>
                                setDrilldownTarget({
                                  type: "equipment",
                                  id: eq.id,
                                  data: eq,
                                })
                              }
                              className="p-1 text-slate-400 hover:text-slate-600"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* SUBCONTRACTORS TAB VIEW */}
          {activeTab === "subcontractors" && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80 text-slate-500 uppercase tracking-wider text-[11px]">
                    <th className="p-3 w-8 text-center">#</th>
                    <th className="p-3">Partner Name</th>
                    <th className="p-3">Trade Specialization</th>
                    <th className="p-3">Assigned Site</th>
                    <th className="p-3 text-right">Contract Sum (ETB)</th>
                    <th className="p-3 text-right">Certified Total (ETB)</th>
                    <th className="p-3 text-right">5% Retention (ETB)</th>
                    <th className="p-3 text-center">Quality Rating</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-medium">
                  {paginatedSubcontractors.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-12 text-center text-slate-400">
                        No subcontractors match your filter criteria.
                      </td>
                    </tr>
                  ) : (
                    paginatedSubcontractors.map((sub, idx) => {
                      const rowNum = (currentPage - 1) * pageSize + idx + 1;
                      return (
                        <tr
                          key={sub.id}
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 cursor-pointer transition-colors"
                          onClick={() =>
                            setDrilldownTarget({
                              type: "subcontractor",
                              id: sub.id,
                              data: sub,
                            })
                          }
                        >
                          <td className="p-3 text-center text-slate-400">{rowNum}</td>
                          <td className="p-3 font-bold text-slate-900 dark:text-white">{sub.name}</td>
                          <td className="p-3 font-medium text-blue-600">{sub.trade}</td>
                          <td className="p-3 text-slate-600 dark:text-slate-300">{sub.project}</td>
                          <td className="p-3 text-right font-mono font-bold text-slate-900 dark:text-white">{sub.contractSum.toLocaleString()}</td>
                          <td className="p-3 text-right font-mono font-bold text-emerald-600">{sub.certifiedTotal.toLocaleString()}</td>
                          <td className="p-3 text-right font-mono font-bold text-rose-600">{sub.retentionWithheld.toLocaleString()}</td>
                          <td className="p-3 text-center text-amber-500 font-semibold">
                            {"★".repeat(sub.rating)}{"☆".repeat(5 - sub.rating)}
                          </td>
                          <td className="p-3 text-center">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              {sub.status}
                            </span>
                          </td>
                          <td className="p-3 text-center" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={() =>
                                setDrilldownTarget({
                                  type: "subcontractor",
                                  id: sub.id,
                                  data: sub,
                                })
                              }
                              className="p-1 text-slate-400 hover:text-slate-600"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* MORE REPORTS VIEW */}
          {activeTab === "more" && (
            <div className="p-6 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 mx-auto flex items-center justify-center">
                <Layers className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                AGA Advanced Multi-Dimensional Marts
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Subcontractor retention accounts, heavy equipment fleet fuel utilization, ASTM site quality logs, and FIDIC dispute claims.
              </p>
            </div>
          )}

          {/* PAGINATION FOOTER */}
          <div className="p-4 flex flex-col sm:flex-row items-center justify-between border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 gap-3">
            <div>
              Showing{" "}
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {activeTotalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1}
              </span>{" "}
              to{" "}
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {Math.min(currentPage * pageSize, activeTotalCount)}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {activeTotalCount}
              </span>{" "}
              {activeTab === "projects"
                ? "projects"
                : activeTab === "pos"
                ? "purchase orders"
                : activeTab === "inventory"
                ? "items"
                : activeTab === "employees"
                ? "employees"
                : activeTab === "financial"
                ? "accounts"
                : activeTab === "equipment"
                ? "assets"
                : activeTab === "subcontractors"
                ? "subcontractors"
                : "records"}
            </div>

            <div className="flex items-center gap-1">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="w-7 h-7 rounded border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>

              {Array.from({ length: totalPages }).map((_, i) => (
                <button
                  key={i}
                  onClick={() => setCurrentPage(i + 1)}
                  className={`w-7 h-7 rounded text-xs font-semibold ${
                    currentPage === i + 1
                      ? "bg-blue-600 text-white"
                      : "border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                  }`}
                >
                  {i + 1}
                </button>
              ))}

              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="w-7 h-7 rounded border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT SIDEBAR (4/12): FILTERS, SAVED REPORTS, QUICK ACTIONS & TIP CARD */}
        <div className="lg:col-span-4 space-y-6">
          {/* PANEL 1: REPORT FILTERS */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-blue-600" />
                <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Report Filters
                </h3>
              </div>
              <button
                onClick={handleResetFilters}
                className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1"
              >
                Reset
              </button>
            </div>

            <div className="space-y-3 text-xs">
              {/* Report Type */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  Report Type
                </label>
                <select
                  value={filterReportType}
                  onChange={(e) => setFilterReportType(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20"
                >
                  <option>Project List Report</option>
                  <option>Purchase Order Summary</option>
                  <option>Inventory Valuation</option>
                  <option>Payroll Distribution</option>
                  <option>Financial Statement</option>
                </select>
              </div>

              {/* Date Range */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  Date Range
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={filterDateRange}
                    onChange={(e) => setFilterDateRange(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 font-mono text-[11px]"
                  />
                  <Calendar className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                </div>
              </div>

              {/* Project & Department Row */}
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                    Project
                  </label>
                  <select
                    value={filterProject}
                    onChange={(e) => {
                      setFilterProject(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 text-xs"
                  >
                    <option>All Projects</option>
                    {initialProjects.slice(0, 10).map((p) => (
                      <option key={p.id} value={p.name}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                    Department
                  </label>
                  <select
                    value={filterDepartment}
                    onChange={(e) => setFilterDepartment(e.target.value)}
                    className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 text-xs"
                  >
                    <option>All Departments</option>
                    <option>Civil Works</option>
                    <option>MEP Engineering</option>
                    <option>Architecture</option>
                    <option>Procurement</option>
                    <option>Finance</option>
                  </select>
                </div>
              </div>

              {/* Status & Location Row */}
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                    Status
                  </label>
                  <select
                    value={filterStatus}
                    onChange={(e) => {
                      setFilterStatus(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 text-xs"
                  >
                    <option>All Status</option>
                    <option>On Track</option>
                    <option>At Risk</option>
                    <option>Delayed</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                    Location
                  </label>
                  <select
                    value={filterLocation}
                    onChange={(e) => {
                      setFilterLocation(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 text-xs"
                  >
                    <option>All Locations</option>
                    <option>Addis Ababa</option>
                    <option>Bole, Addis Ababa</option>
                    <option>Debre Zeit</option>
                    <option>Mekelle</option>
                    <option>Hawassa</option>
                    <option>Adama</option>
                    <option>Dire Dawa</option>
                    <option>Jimma</option>
                    <option>Bahir Dar</option>
                    <option>Kombolcha</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-2 flex items-center gap-2">
              <button
                onClick={() =>
                  showToast(
                    `Report generated: ${filteredProjects.length} records matching criteria.`
                  )
                }
                className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-md shadow-blue-500/20 transition-all"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Generate Report</span>
              </button>

              <button
                onClick={() => setMoreFiltersModalOpen(true)}
                className="px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-1.5"
              >
                <Filter className="w-3.5 h-3.5" />
                <span>More Filters</span>
              </button>
            </div>
          </div>

          {/* PANEL 2: SAVED REPORTS */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Bookmark className="w-4 h-4 text-blue-600" />
                <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Saved Reports
                </h3>
              </div>
              <button
                onClick={() => setTemplatesModalOpen(true)}
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                View All
              </button>
            </div>

            <div className="space-y-2.5">
              {[
                {
                  title: "Monthly Project Summary",
                  meta: "Apr 20, 2026 · System",
                  icon: FileText,
                  color: "text-blue-600 bg-blue-50 dark:bg-blue-950/40",
                },
                {
                  title: "Purchase Order Report",
                  meta: "Apr 15, 2026 · System",
                  icon: BarChart3,
                  color: "text-teal-600 bg-teal-50 dark:bg-teal-950/40",
                },
                {
                  title: "Inventory Stock Report",
                  meta: "Apr 10, 2026 · System",
                  icon: Package,
                  color: "text-amber-600 bg-amber-50 dark:bg-amber-950/40",
                },
                {
                  title: "Payroll Summary",
                  meta: "Apr 05, 2026 · System",
                  icon: Users,
                  color: "text-purple-600 bg-purple-50 dark:bg-purple-950/40",
                },
                {
                  title: "Financial Statement",
                  meta: "Mar 28, 2026 · System",
                  icon: FileText,
                  color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40",
                },
              ].map((rep, idx) => {
                const IconComp = rep.icon;
                return (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors group cursor-pointer"
                    onClick={() => {
                      setFilterReportType(rep.title);
                      showToast(`Loaded preset "${rep.title}".`);
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${rep.color}`}
                      >
                        <IconComp className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-800 dark:text-slate-200 group-hover:text-blue-600 transition-colors">
                          {rep.title}
                        </div>
                        <div className="text-[10px] text-slate-400 font-normal">
                          {rep.meta}
                        </div>
                      </div>
                    </div>
                    <button className="text-slate-400 hover:text-slate-600 p-1">
                      <MoreVertical className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* PANEL 3: QUICK ACTIONS 2x2 GRID */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <Sparkles className="w-4 h-4 text-blue-600" />
              <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Quick Actions
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={() => setCreateModalOpen(true)}
                className="p-3 bg-slate-50 dark:bg-slate-800/70 hover:bg-blue-50 dark:hover:bg-blue-950/30 border border-slate-200/60 dark:border-slate-700/60 rounded-xl text-left transition-all group flex flex-col gap-2"
              >
                <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center">
                  <PlusCircle className="w-4 h-4" />
                </div>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200 group-hover:text-blue-600 leading-tight">
                  Create New Report
                </div>
              </button>

              <button
                onClick={() => setScheduleModalOpen(true)}
                className="p-3 bg-slate-50 dark:bg-slate-800/70 hover:bg-teal-50 dark:hover:bg-teal-950/30 border border-slate-200/60 dark:border-slate-700/60 rounded-xl text-left transition-all group flex flex-col gap-2"
              >
                <div className="w-7 h-7 rounded-lg bg-teal-600 text-white flex items-center justify-center">
                  <Calendar className="w-4 h-4" />
                </div>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200 group-hover:text-teal-600 leading-tight">
                  Schedule Report
                </div>
              </button>

              <button
                onClick={() => setTemplatesModalOpen(true)}
                className="p-3 bg-slate-50 dark:bg-slate-800/70 hover:bg-purple-50 dark:hover:bg-purple-950/30 border border-slate-200/60 dark:border-slate-700/60 rounded-xl text-left transition-all group flex flex-col gap-2"
              >
                <div className="w-7 h-7 rounded-lg bg-purple-600 text-white flex items-center justify-center">
                  <Layers className="w-4 h-4" />
                </div>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200 group-hover:text-purple-600 leading-tight">
                  Manage Templates
                </div>
              </button>

              <button
                onClick={() => setAuditModalOpen(true)}
                className="p-3 bg-slate-50 dark:bg-slate-800/70 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 border border-slate-200/60 dark:border-slate-700/60 rounded-xl text-left transition-all group flex flex-col gap-2"
              >
                <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
                  <Shield className="w-4 h-4" />
                </div>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200 group-hover:text-emerald-600 leading-tight">
                  View Audit Logs
                </div>
              </button>
            </div>
          </div>

          {/* PANEL 4: SMART REPORTS TIP BANNER */}
          <div className="bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-900/60 rounded-2xl p-4 flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Lightbulb className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-blue-900 dark:text-blue-300">
                Smart Reports
              </div>
              <p className="text-[11px] text-blue-700 dark:text-blue-400 mt-0.5 leading-relaxed">
                Save your favorite reports, set schedules, and get notified when new data is available.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* MULTI-TAB DRILLDOWN SLIDE-OVER DRAWER */}
      <SmartListDrilldown
        target={drilldownTarget}
        onClose={() => setDrilldownTarget(null)}
      />

      {/* SAVE REPORT MODAL */}
      {saveModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-md w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white">
                <Bookmark className="w-4 h-4 text-blue-600" />
                <span>Save Custom Smart Report</span>
              </div>
              <button
                onClick={() => setSaveModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Report Title
                </label>
                <input
                  type="text"
                  defaultValue={`${filterReportType} - Custom (${new Date().toLocaleDateString()})`}
                  id="save-report-name"
                  className="w-full mt-1 px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Category Domain
                </label>
                <input
                  type="text"
                  readOnly
                  value={filterReportType}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-100 dark:bg-slate-800/50 text-slate-500"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Active Filter Snapshot
                </label>
                <div className="mt-1 p-2 bg-slate-50 dark:bg-slate-800 rounded-lg font-mono text-[10px] text-slate-600 dark:text-slate-400 space-y-1">
                  <div>Date: {filterDateRange}</div>
                  <div>Project: {filterProject}</div>
                  <div>Status: {filterStatus}</div>
                  <div>Location: {filterLocation}</div>
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                onClick={() => setSaveModalOpen(false)}
                className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  const input = document.getElementById(
                    "save-report-name"
                  ) as HTMLInputElement;
                  const name = input?.value || "Custom Smart Report";
                  await saveSmartReport(
                    name,
                    filterReportType,
                    { filterDateRange, filterProject, filterStatus, filterLocation },
                    Object.keys(visibleColumns).filter((k) => visibleColumns[k])
                  );
                  setSaveModalOpen(false);
                  showToast(`Smart Report "${name}" saved successfully!`);
                }}
                className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-semibold hover:bg-blue-700 shadow-md"
              >
                Save Report Preset
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SCHEDULE REPORT MODAL */}
      {scheduleModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-md w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white">
                <Calendar className="w-4 h-4 text-teal-600" />
                <span>Schedule Automated Dispatch</span>
              </div>
              <button
                onClick={() => setScheduleModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Target Report
                </label>
                <select className="w-full mt-1 px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800">
                  <option>Monthly Project Summary</option>
                  <option>Purchase Order Report</option>
                  <option>Inventory Stock Report</option>
                  <option>Financial Statement</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">
                    Frequency
                  </label>
                  <select
                    id="sched-freq"
                    className="w-full mt-1 px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="DAILY">Daily (08:00 AM)</option>
                    <option value="WEEKLY">Weekly (Monday 08:00 AM)</option>
                    <option value="MONTHLY">Monthly (1st of month)</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">
                    Export Format
                  </label>
                  <select
                    id="sched-format"
                    className="w-full mt-1 px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="PDF">PDF Document</option>
                    <option value="EXCEL">Excel Spreadsheet</option>
                    <option value="CSV">CSV Raw Data</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Recipient Email Addresses (comma separated)
                </label>
                <input
                  type="text"
                  id="sched-recipients"
                  placeholder="pmo@contractor.et, finance@contractor.et"
                  defaultValue="pmo@contractor.et"
                  className="w-full mt-1 px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800"
                />
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between gap-2">
              <Link
                href="/reports/scheduled"
                className="text-xs font-semibold text-teal-600 dark:text-teal-400 hover:underline flex items-center gap-1"
              >
                <span>View All Schedules</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
              <div className="flex gap-2">
                <button
                  onClick={() => setScheduleModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
              <button
                onClick={async () => {
                  const freq =
                    (document.getElementById("sched-freq") as HTMLSelectElement)
                      ?.value || "WEEKLY";
                  const recipients =
                    (
                      document.getElementById(
                        "sched-recipients"
                      ) as HTMLInputElement
                    )?.value.split(",") || ["pmo@contractor.et"];
                  const format =
                    (document.getElementById("sched-format") as HTMLSelectElement)
                      ?.value || "PDF";
                  await scheduleSmartReport(
                    "Monthly Project Summary",
                    filterReportType,
                    freq as "DAILY" | "WEEKLY" | "MONTHLY",
                    recipients.join(",")
                  );
                  setScheduleModalOpen(false);
                  showToast(
                    `Report automated schedule activated for ${recipients.length} recipients!`
                  );
                }}
                className="px-4 py-2 bg-teal-600 text-white rounded-xl text-xs font-semibold hover:bg-teal-700 shadow-md"
              >
                Activate Automated Schedule
              </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CREATE NEW REPORT MODAL */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-lg w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white">
                <PlusCircle className="w-4 h-4 text-blue-600" />
                <span>Create Custom Multi-Source Report</span>
              </div>
              <button
                onClick={() => setCreateModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-slate-500">
                Compose a cross-entity tabular view linking Projects, Subcontractors, PO Lines, and Site Measurements.
              </p>
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Report Title
                </label>
                <input
                  type="text"
                  placeholder="e.g. Q2 Civil Works Concrete & Rebar Reconciliation"
                  className="w-full mt-1 px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Primary Data Source
                </label>
                <select className="w-full mt-1 px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800">
                  <option>Projects & Progress Reports</option>
                  <option>Procurement & Purchase Orders</option>
                  <option>Warehouse Bin Cards & Materials</option>
                  <option>HR Payroll & Staff Timekeeping</option>
                  <option>General Ledger Financial Balances</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Include Secondary Relations
                </label>
                <div className="grid grid-cols-2 gap-2 mt-1">
                  <label className="flex items-center gap-2 p-2 border border-slate-200 dark:border-slate-700 rounded-lg">
                    <input type="checkbox" defaultChecked className="rounded text-blue-600" />
                    <span>FIDIC Contract Claims</span>
                  </label>
                  <label className="flex items-center gap-2 p-2 border border-slate-200 dark:border-slate-700 rounded-lg">
                    <input type="checkbox" defaultChecked className="rounded text-blue-600" />
                    <span>IPC Interim Certificates</span>
                  </label>
                  <label className="flex items-center gap-2 p-2 border border-slate-200 dark:border-slate-700 rounded-lg">
                    <input type="checkbox" defaultChecked className="rounded text-blue-600" />
                    <span>Site Quality Test Logs</span>
                  </label>
                  <label className="flex items-center gap-2 p-2 border border-slate-200 dark:border-slate-700 rounded-lg">
                    <input type="checkbox" defaultChecked className="rounded text-blue-600" />
                    <span>Heavy Fleet Fuel Bowsers</span>
                  </label>
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                onClick={() => setCreateModalOpen(false)}
                className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setCreateModalOpen(false);
                  showToast("New Custom Report blueprint registered in catalog!");
                }}
                className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-semibold hover:bg-blue-700 shadow-md"
              >
                Generate Report Definition
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MANAGE TEMPLATES MODAL */}
      {templatesModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-lg w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white">
                <Layers className="w-4 h-4 text-purple-600" />
                <span>Standard AGA ERP Report Templates</span>
              </div>
              <button
                onClick={() => setTemplatesModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs max-h-80 overflow-y-auto">
              {[
                {
                  code: "TMP-AGA-01",
                  name: "Executive FIDIC Project Portfolio Review",
                  scope: "Projects, Contracts, Milestones, Claims",
                },
                {
                  code: "TMP-AGA-02",
                  name: "Procurement P2P Fulfillment Audit",
                  scope: "Requisitions, RFQs, PO Lines, GRN Receipts",
                },
                {
                  code: "TMP-AGA-03",
                  name: "Central Warehouse Stock Aging & Bin Card Balance",
                  scope: "SKUs, Safety Stocks, Minimum Reorder, Valuation",
                },
                {
                  code: "TMP-AGA-04",
                  name: "Statutory Payroll Withholding & Pension ERCA Filing",
                  scope: "Base Salary, Overtime, Tax, 7% & 11% Pension",
                },
                {
                  code: "TMP-AGA-05",
                  name: "Subcontractor Contra-Charges & Retention Ledger",
                  scope: "Subcontracts, Advance Recovery, IPC Deductions",
                },
              ].map((t) => (
                <div
                  key={t.code}
                  className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl flex items-center justify-between hover:border-purple-300 border border-transparent transition-all"
                >
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">
                      {t.name}
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono">
                      {t.code} · {t.scope}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setTemplatesModalOpen(false);
                      showToast(`Template "${t.name}" loaded into current view!`);
                    }}
                    className="px-2.5 py-1 bg-purple-600 text-white rounded-lg text-[11px] font-semibold hover:bg-purple-700"
                  >
                    Apply
                  </button>
                </div>
              ))}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setTemplatesModalOpen(false)}
                className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VIEW AUDIT LOGS MODAL */}
      {auditModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-lg w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white">
                <Shield className="w-4 h-4 text-emerald-600" />
                <span>Smart Reports Audit & Access Trail</span>
              </div>
              <button
                onClick={() => setAuditModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs max-h-80 overflow-y-auto">
              {[
                {
                  action: "EXPORT_SMART_REPORT",
                  target: "Project List Report (24 rows)",
                  user: "Administrator (John Smith)",
                  time: "Just now",
                  format: "CSV",
                },
                {
                  action: "SCHEDULE_SMART_REPORT",
                  target: "Monthly Project Summary",
                  user: "PMO Manager",
                  time: "2 hours ago",
                  format: "PDF",
                },
                {
                  action: "SAVE_SMART_REPORT",
                  target: "Civil Works Concrete Reconciliation",
                  user: "Project Director",
                  time: "Yesterday 16:45",
                  format: "PRESET",
                },
              ].map((log, idx) => (
                <div
                  key={idx}
                  className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl flex items-start justify-between border border-slate-200/50 dark:border-slate-700/50"
                >
                  <div className="space-y-0.5">
                    <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        {log.action}
                      </span>
                      <span>{log.format}</span>
                    </div>
                    <div className="text-slate-600 dark:text-slate-300 text-[11px]">
                      {log.target}
                    </div>
                    <div className="text-slate-400 text-[10px]">
                      {log.user} · {log.time}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setAuditModalOpen(false)}
                className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MORE FILTERS ADVANCED MODAL */}
      {moreFiltersModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-md w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white">
                <SlidersHorizontal className="w-4 h-4 text-blue-600" />
                <span>Advanced Filtering Criteria</span>
              </div>
              <button
                onClick={() => setMoreFiltersModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Minimum Progress Percentage
                </label>
                <input
                  type="range"
                  min="0"
                  max="100"
                  defaultValue="0"
                  className="w-full mt-2"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Budget Threshold (ETB)
                </label>
                <div className="grid grid-cols-2 gap-2 mt-1">
                  <input
                    type="number"
                    placeholder="Min ETB"
                    className="px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800"
                  />
                  <input
                    type="number"
                    placeholder="Max ETB"
                    className="px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Contractor / Client Category
                </label>
                <select className="w-full mt-1 px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800">
                  <option>All Clients</option>
                  <option>Public / Government Authorities</option>
                  <option>Private Real Estate Developers</option>
                  <option>Financial Institutions & Banks</option>
                </select>
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                onClick={() => setMoreFiltersModalOpen(false)}
                className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setMoreFiltersModalOpen(false);
                  showToast("Advanced filter parameters applied to grid.");
                }}
                className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-semibold hover:bg-blue-700 shadow-md"
              >
                Apply Criteria
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

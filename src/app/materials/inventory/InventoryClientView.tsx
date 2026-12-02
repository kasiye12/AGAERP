"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Package,
  Search,
  Filter,
  ArrowRightLeft,
  Upload,
  Download,
  Building2,
  DollarSign,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  ChevronDown,
  Layers,
  MapPin,
  Scale,
  Calendar,
  Warehouse,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  BarChart3,
  Clock,
  FileSpreadsheet,
  Printer,
  RefreshCw,
  SlidersHorizontal,
  Grid,
  List,
  Info,
  AlertCircle,
  Truck,
  ArrowUpRight,
  ShieldAlert,
  FileText,
  Eye,
  Fuel,
  ClipboardCheck,
  Lock,
  Trash2,
} from "lucide-react";
import {
  ReceiveGoodsModal,
  ReceiveGoodsFromPOModal,
  ApprovedPOOption,
  IssueMaterialModal,
  TransferMaterialModal,
  ReturnMaterialModal,
  ReconcileStockModal,
  ViewInventoryTransactionModal,
  EditInventoryTransactionModal,
  DeleteInventoryTransactionButton,
} from "./InventoryModals";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { StoreVoucherModal, StoreVoucherData } from "@/components/common/StoreVoucherModal";
import { StatusBadge } from "@/components/common/StatusBadge";
import { MaterialsCatalogClient } from "../MaterialsCatalogClient";
import {
  AddMaterialModal,
  ManageCategoriesModal,
  MaterialCategoryOption,
} from "../MaterialModals";
import MaterialRequestsClientView, {
  SerializedMaterialRequest,
  SerializedInventoryTransaction,
} from "../requests/MaterialRequestsClientView";
import { DeliveriesClientView } from "../deliveries/DeliveriesClientView";
import { DisposalClientView } from "../disposal/DisposalClientView";

export type InventoryTabKey =
  | "stock"
  | "vouchers"
  | "requests"
  | "deliveries"
  | "catalog"
  | "disposal"
  | "reorder"
  | "stores"
  | "critical";

export interface MaterialItemData {
  id: string;
  code: string;
  name: string;
  category: string;
  uom: string;
  unitCost: number;
  inventory: {
    id: string;
    quantityOnHand: number;
    reorderLevel: number;
    store: {
      id: string;
      name: string;
      location: string | null;
    };
  }[];
}

export interface StoreData {
  id: string;
  name: string;
  location: string | null;
}

export interface ProjectData {
  id: string;
  code: string;
  name: string;
}

export interface TransactionData {
  id: string;
  voucherType: string;
  voucherNo: string;
  date: string;
  quantity: number;
  unitPrice: number;
  remarks: string | null;
  status: string;
  material: {
    name: string;
    code: string;
    uom: string;
  };
  store: {
    name: string;
  } | null;
  destinationStoreId?: string | null;
  project: {
    code: string;
    name: string;
  } | null;
}

interface InventoryClientViewProps {
  initialTab?: InventoryTabKey;
  materials: MaterialItemData[];
  stores: StoreData[];
  projects: ProjectData[];
  transactions: TransactionData[];
  totalStockValuation: number;
  lowStockCount: number;
  approvedPurchaseOrders?: ApprovedPOOption[];
  materialRequests?: SerializedMaterialRequest[];
  requestTransactions?: SerializedInventoryTransaction[];
  deliveryItems?: any[];
  deliveryTotalCount?: number;
  deliveryStats?: any;
  deliveryCategories?: string[];
  deliveryProjects?: string[];
  disposalRecords?: any[];
  materialCategories?: MaterialCategoryOption[];
}

export function InventoryClientView({
  initialTab = "stock",
  materials,
  stores,
  projects,
  transactions,
  totalStockValuation,
  lowStockCount,
  approvedPurchaseOrders = [],
  materialRequests = [],
  requestTransactions = [],
  deliveryItems = [],
  deliveryTotalCount = 0,
  deliveryStats = { totalCount: 0, totalQuantity: 0, categories: [], projects: [] },
  deliveryCategories = [],
  deliveryProjects = [],
  disposalRecords = [],
  materialCategories = [],
}: InventoryClientViewProps) {
  const [activeTab, setActiveTab] = useState<InventoryTabKey>(initialTab);
  const [categoryList, setCategoryList] = useState<MaterialCategoryOption[]>(materialCategories);

  const handleCategoryCreated = (newCat: MaterialCategoryOption) => {
    setCategoryList((prev) => {
      if (prev.some((c) => c.name.toLowerCase() === newCat.name.toLowerCase())) {
        return prev;
      }
      return [...prev, newCat].sort((a, b) => a.name.localeCompare(b.name));
    });
  };

  const selectTab = (tab: InventoryTabKey) => {
    setActiveTab(tab);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", tab);
      window.history.replaceState({}, "", url.toString());
    }
  };
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [selectedStore, setSelectedStore] = useState("ALL");
  const [selectedUom, setSelectedUom] = useState("ALL");
  const [stockHealthFilter, setStockHealthFilter] = useState<"ALL" | "LOW" | "NORMAL" | "OUT">("ALL");
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");
  const [voucherTypeFilter, setVoucherTypeFilter] = useState("ALL");
  const [selectedVoucher, setSelectedVoucher] = useState<StoreVoucherData | null>(null);
  const [expandedMaterial, setExpandedMaterial] = useState<Record<string, boolean>>({});

  // Reconciliation modal states
  const [reconcileTarget, setReconcileTarget] = useState<{ materialId: string; storeId: string } | null>(null);
  const [isReconcileModalOpen, setIsReconcileModalOpen] = useState(false);
  const [criticalFilter, setCriticalFilter] = useState<"ALL" | "FUEL" | "TIRES" | "CAPS">("ALL");
  const [showVoucherLibrary, setShowVoucherLibrary] = useState(false);

  const storeMap = useMemo(() => {
    const map = new Map<string, string>();
    stores.forEach((s) => map.set(s.id, s.name));
    return map;
  }, [stores]);

  const toggleExpand = (id: string) => {
    setExpandedMaterial((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Categories extracted from dataset + managed MaterialCategory master
  const categories = useMemo(() => {
    const set = new Set<string>(categoryList.map((c) => c.name));
    materials.forEach((m) => {
      if (m.category) set.add(m.category);
    });
    return ["ALL", ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [materials, categoryList]);

  // Unit of Measures extracted from dataset
  const uoms = useMemo(() => {
    const set = new Set<string>();
    materials.forEach((m) => {
      if (m.uom) set.add(m.uom);
    });
    return ["ALL", ...Array.from(set).sort()];
  }, [materials]);

  // Filtered materials
  const filteredMaterials = useMemo(() => {
    return materials.filter((mat) => {
      // Category filter
      if (selectedCategory !== "ALL" && mat.category !== selectedCategory) {
        return false;
      }

      // UoM filter
      if (selectedUom !== "ALL" && mat.uom !== selectedUom) {
        return false;
      }

      // Store filter
      if (
        selectedStore !== "ALL" &&
        !mat.inventory.some((inv) => inv.store.id === selectedStore)
      ) {
        return false;
      }

      // Stock Health filter
      const totalQty = mat.inventory.reduce((sum, inv) => sum + inv.quantityOnHand, 0);
      const totalReorder = mat.inventory.reduce((sum, inv) => sum + inv.reorderLevel, 0) || 20;

      if (stockHealthFilter === "OUT" && totalQty > 0) return false;
      if (stockHealthFilter === "LOW" && (totalQty === 0 || totalQty > totalReorder)) return false;
      if (stockHealthFilter === "NORMAL" && totalQty <= totalReorder) return false;

      // Text search across all fields (code, name, category, uom, depot names)
      if (searchQuery.trim()) {
        const queryTokens = searchQuery.toLowerCase().trim().split(/\s+/);
        const code = mat.code.toLowerCase();
        const name = mat.name.toLowerCase();
        const category = mat.category.toLowerCase();
        const uom = mat.uom.toLowerCase();
        const storeNames = mat.inventory.map((inv) => inv.store.name.toLowerCase()).join(" ");

        const combinedText = `${code} ${name} ${category} ${uom} ${storeNames}`;
        const allTokensMatch = queryTokens.every((token) => combinedText.includes(token));
        if (!allTokensMatch) return false;
      }

      return true;
    });
  }, [materials, selectedCategory, selectedUom, selectedStore, stockHealthFilter, searchQuery]);

  // Filtered transactions
  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      if (voucherTypeFilter !== "ALL" && tx.voucherType !== voucherTypeFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const noMatch = tx.voucherNo.toLowerCase().includes(q);
        const matMatch =
          tx.material.name.toLowerCase().includes(q) ||
          tx.material.code.toLowerCase().includes(q);
        const storeMatch = tx.store?.name.toLowerCase().includes(q);
        const projMatch =
          tx.project?.code.toLowerCase().includes(q) ||
          tx.project?.name.toLowerCase().includes(q);
        const remarkMatch = tx.remarks?.toLowerCase().includes(q);
        if (!noMatch && !matMatch && !storeMatch && !projMatch && !remarkMatch) {
          return false;
        }
      }
      return true;
    });
  }, [transactions, voucherTypeFilter, searchQuery]);

  // Critical Fleet Consumables (Gas Oil, Heavy Tires, Radiator Caps)
  const criticalItems = useMemo(() => {
    return materials.filter((m) => {
      const isFuel = m.code === "MAT-FUEL-DIESEL" || m.name.toLowerCase().includes("gas oil") || m.name.toLowerCase().includes("diesel");
      const isTire = m.code.startsWith("EQ-TIR-") || m.name.toLowerCase().includes("tire") || m.name.toLowerCase().includes("tyre");
      const isCap = m.code.startsWith("EQ-CAP-") || m.name.toLowerCase().includes("radiator");
      return isFuel || isTire || isCap;
    });
  }, [materials]);

  const fuelItems = useMemo(() => criticalItems.filter((m) => m.code === "MAT-FUEL-DIESEL" || m.name.toLowerCase().includes("gas oil") || m.name.toLowerCase().includes("diesel")), [criticalItems]);
  const tireItems = useMemo(() => criticalItems.filter((m) => m.code.startsWith("EQ-TIR-") || m.name.toLowerCase().includes("tire") || m.name.toLowerCase().includes("tyre")), [criticalItems]);
  const capItems = useMemo(() => criticalItems.filter((m) => m.code.startsWith("EQ-CAP-") || m.name.toLowerCase().includes("radiator")), [criticalItems]);

  const totalFuelLiters = useMemo(() => fuelItems.reduce((acc, m) => acc + m.inventory.reduce((sum, inv) => sum + inv.quantityOnHand, 0), 0), [fuelItems]);
  const totalTiresCount = useMemo(() => tireItems.reduce((acc, m) => acc + m.inventory.reduce((sum, inv) => sum + inv.quantityOnHand, 0), 0), [tireItems]);
  const totalCapsCount = useMemo(() => capItems.reduce((acc, m) => acc + m.inventory.reduce((sum, inv) => sum + inv.quantityOnHand, 0), 0), [capItems]);
  const savTransactions = useMemo(() => transactions.filter((t) => t.voucherType === "SAV"), [transactions]);

  const filteredCriticalMaterials = useMemo(() => {
    let list = criticalItems;
    if (criticalFilter === "FUEL") list = fuelItems;
    else if (criticalFilter === "TIRES") list = tireItems;
    else if (criticalFilter === "CAPS") list = capItems;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter((m) =>
        m.name.toLowerCase().includes(q) ||
        m.code.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q) ||
        m.inventory.some((inv) => inv.store.name.toLowerCase().includes(q))
      );
    }
    return list;
  }, [criticalItems, fuelItems, tireItems, capItems, criticalFilter, searchQuery]);

  // Summary Metrics
  const summaryMetrics = useMemo(() => {
    const totalItems = materials.length;
    let criticalItems = 0;
    let zeroStockItems = 0;
    let healthyItems = 0;

    materials.forEach((m) => {
      const totalQty = m.inventory.reduce((sum, inv) => sum + inv.quantityOnHand, 0);
      const reorder = m.inventory.reduce((sum, inv) => sum + inv.reorderLevel, 0) || 20;
      if (totalQty === 0) zeroStockItems++;
      else if (totalQty <= reorder) criticalItems++;
      else healthyItems++;
    });

    // Transaction voucher breakdown totals
    const voucherCounts = {
      GRN: transactions.filter((t) => t.voucherType === "GRN").length,
      SIV: transactions.filter((t) => t.voucherType === "SIV").length,
      ISTV: transactions.filter((t) => t.voucherType === "ISTV").length,
      SRV: transactions.filter((t) => t.voucherType === "SRV").length,
      SAV: transactions.filter((t) => t.voucherType === "SAV").length,
    };

    return {
      totalItems,
      criticalItems,
      zeroStockItems,
      healthyItems,
      voucherCounts,
    };
  }, [materials, transactions]);

  // CSV Export handler
  const handleExportCSV = () => {
    const headers = [
      "SKU Code",
      "Material Name",
      "Category",
      "Unit of Measure",
      "Standard Unit Cost (ETB)",
      "Total Quantity On Hand",
      "Total Inventory Value (ETB)",
      "Cumulative Reorder Level",
      "Stock Status",
    ];

    const rows = filteredMaterials.map((mat) => {
      const totalQty = mat.inventory.reduce((sum, inv) => sum + inv.quantityOnHand, 0);
      const totalReorder = mat.inventory.reduce((sum, inv) => sum + inv.reorderLevel, 0);
      const totalVal = totalQty * mat.unitCost;
      let status = "Adequate";
      if (totalQty === 0) status = "Out of Stock";
      else if (totalQty <= totalReorder) status = "Low Stock Alert";

      return [
        `"${mat.code}"`,
        `"${mat.name.replace(/"/g, '""')}"`,
        `"${mat.category}"`,
        `"${mat.uom}"`,
        mat.unitCost.toFixed(2),
        totalQty.toFixed(2),
        totalVal.toFixed(2),
        totalReorder.toFixed(2),
        `"${status}"`,
      ];
    });

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    link.setAttribute("download", `AGA_INVENTORY_STOCK_VALUATION_${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  const getVoucherBadgeClass = (type: string) => {
    switch (type) {
      case "GRN":
        return "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800";
      case "SIV":
        return "bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-800";
      case "ISTV":
        return "bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-800";
      case "SRV":
        return "bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-300 dark:border-purple-800";
      case "SAV":
        return "bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border-teal-300 dark:border-teal-800";
      default:
        return "bg-gray-100 text-gray-700 border-gray-200 dark:bg-slate-800 dark:text-gray-300 dark:border-slate-700";
    }
  };

  const getModelNo = (type: string): string => {
    switch (type) {
      case "SIV":
        return "19";
      case "SRV":
        return "20";
      case "ISTV":
        return "21";
      case "GRN":
        return "22";
      case "SAV":
        return "23";
      default:
        return "19";
    }
  };

  const openVoucherFromTx = (tx: TransactionData) => {
    const destStoreName = tx.destinationStoreId ? storeMap.get(tx.destinationStoreId) : null;

    let supplierName: string | null = null;
    let waybillNo: string | null = null;
    let truckPlateNo: string | null = null;
    let driverName: string | null = null;
    let requisitionNo: string | null = null;
    let purposeOrWbs: string | null = null;
    let reasonForReturn: string | null = null;

    if (tx.remarks) {
      const suppMatch = tx.remarks.match(/Supplier:\s*([^,;)]+)/i);
      if (suppMatch) supplierName = suppMatch[1].trim();

      const wbMatch = tx.remarks.match(/Waybill:\s*([^,;)]+)/i);
      if (wbMatch) waybillNo = wbMatch[1].trim();

      const reqMatch = tx.remarks.match(/Requisition:\s*([^,;)]+)/i) || tx.remarks.match(/REQ-[A-Z0-9-]+/i);
      if (reqMatch) requisitionNo = reqMatch[0].replace(/Requisition:\s*/i, "").trim();

      if (tx.voucherType === "SIV") {
        purposeOrWbs = tx.remarks;
      } else if (tx.voucherType === "SRV") {
        reasonForReturn = tx.remarks;
      }
    }

    if (tx.voucherType === "GRN" && !supplierName) {
      supplierName = tx.remarks?.includes("Dangote")
        ? "Dangote Cement PLC"
        : tx.remarks?.includes("CCECC")
        ? "CCECC Steel Mills Ltd"
        : tx.remarks?.includes("TotalEnergies")
        ? "TotalEnergies Marketing Ethiopia"
        : tx.remarks?.includes("Mugher")
        ? "Mugher Cement Enterprise"
        : "Approved Commercial Vendor";
    }

    const voucherData: StoreVoucherData = {
      voucherType: tx.voucherType,
      voucherNo: tx.voucherNo,
      date: tx.date,
      status: tx.status || "APPROVED",
      storeName: tx.store?.name || "Central Logistics & Equipment Depot - Kality",
      storeLocation: "Kality Industrial Zone, Addis Ababa",
      destinationStoreName: destStoreName,
      projectCode: tx.project?.code,
      projectName: tx.project?.name,
      projectLocation: tx.project?.name.includes("Awash")
        ? "Awash, Afar Region"
        : tx.project?.name.includes("Ambo")
        ? "Ambo, Oromia Region"
        : "Addis Ababa",
      requisitionNo: requisitionNo || (tx.voucherType === "SIV" ? `REQ-CORR-014` : undefined),
      purposeOrWbs: purposeOrWbs || (tx.voucherType === "SIV" ? "Site Construction & Civil Operations" : undefined),
      supplierName: supplierName || undefined,
      purchaseOrderNo: tx.voucherType === "GRN" ? `LPO-2024-${tx.voucherNo.replace(/^[^-]+-/, "")}` : undefined,
      waybillNo: waybillNo || (tx.voucherType === "GRN" ? `WB-${tx.voucherNo.replace(/^[^-]+-/, "")}` : undefined),
      truckPlateNo: tx.voucherType === "ISTV" ? "ET-3-4921 AA (Isuzu FSR Tipper)" : "ET-3-89412 AA",
      driverName: tx.voucherType === "ISTV" ? "Mulatu Kebede (+251 911 445566)" : undefined,
      reasonForReturn: reasonForReturn || (tx.voucherType === "SRV" ? "Surplus unused stock returned following completion of pour" : undefined),
      condition: tx.voucherType === "SRV" ? "Sound, Clean & Fully Reusable (ጥሩ ሁኔታ)" : undefined,
      remarks: tx.remarks,
      items: [
        {
          itemNo: 1,
          code: tx.material.code,
          name: tx.material.name,
          uom: tx.material.uom,
          quantity: tx.quantity,
          unitPrice: tx.unitPrice > 0 ? tx.unitPrice : null,
          totalPrice: tx.unitPrice > 0 ? tx.quantity * tx.unitPrice : null,
          remarks: tx.remarks || "Inspected & Verified",
        },
      ],
    };

    setSelectedVoucher(voucherData);
  };

  const openSampleModelVoucher = (modelType: "GRN" | "SIV" | "ISTV" | "SRV") => {
    const matchedTx = transactions.find((t) => t.voucherType === modelType);
    if (matchedTx) {
      openVoucherFromTx(matchedTx);
      return;
    }

    // Default authentic templates if none exists in current filtered slice
    const sampleVouchers: Record<string, StoreVoucherData> = {
      GRN: {
        voucherType: "GRN",
        voucherNo: "GRN-2024-0091",
        date: new Date().toISOString(),
        status: "APPROVED",
        supplierName: "Dangote Cement PLC (Ethiopia)",
        purchaseOrderNo: "LPO-2024-0048",
        waybillNo: "WB-DAN-4412",
        truckPlateNo: "ET-3-89412 AA",
        storeName: "Central Logistics & Equipment Depot - Kality",
        projectName: "Awash Bridge Construction",
        projectCode: "PRJ-AWASH-01",
        items: [
          {
            itemNo: 1,
            code: "MAT-CEM-01",
            name: "Dangote Ordinary Portland Cement (OPC 42.5N)",
            uom: "Quintal",
            quantity: 1200,
            unitPrice: 1450,
            totalPrice: 1740000,
            remarks: "ASTM C150 Type I standard & EBCS-2 certified sound batch intake",
          },
        ],
      },
      SIV: {
        voucherType: "SIV",
        voucherNo: "SIV-2024-0112",
        date: new Date().toISOString(),
        status: "APPROVED",
        storeName: "Central Logistics & Equipment Depot - Kality",
        projectName: "Addis Ababa Corridor Development – Megenagna Bus & Taxi Terminal",
        projectCode: "PRJ-CORRIDOR-09",
        requisitionNo: "REQ-CORR-014",
        purposeOrWbs: "Ground floor bus terminal slab pouring per Resident Engineer request",
        items: [
          {
            itemNo: 1,
            code: "MAT-CEM-01",
            name: "Dangote Ordinary Portland Cement (OPC 42.5N)",
            uom: "Quintal",
            quantity: 215,
            unitPrice: 1450,
            totalPrice: 311750,
            remarks: "Issued for batching C-30 slab concrete pour",
          },
        ],
      },
      ISTV: {
        voucherType: "ISTV",
        voucherNo: "ISTV-2024-0041",
        date: new Date().toISOString(),
        status: "APPROVED",
        storeName: "Central Logistics & Equipment Depot - Kality",
        destinationStoreName: "Megenagna Terminal Site Store",
        projectName: "Addis Ababa Corridor Development – Megenagna Bus & Taxi Terminal",
        projectCode: "PRJ-CORRIDOR-09",
        truckPlateNo: "ET-3-4921 AA (Isuzu FSR Tipper)",
        driverName: "Mulatu Kebede (+251 911 445566)",
        items: [
          {
            itemNo: 1,
            code: "MAT-CEM-01",
            name: "Dangote Ordinary Portland Cement (OPC 42.5N)",
            uom: "Quintal",
            quantity: 300,
            unitPrice: 1450,
            totalPrice: 435000,
            remarks: "Inter-store transfer from Central Yard to Megenagna site depot",
          },
        ],
      },
      SRV: {
        voucherType: "SRV",
        voucherNo: "SRV-2024-0021",
        date: new Date().toISOString(),
        status: "APPROVED",
        storeName: "Megenagna Terminal Site Store",
        projectName: "Addis Ababa Corridor Development – Megenagna Bus & Taxi Terminal",
        projectCode: "PRJ-CORRIDOR-09",
        originalSivNo: "SIV-2024-0108",
        reasonForReturn: "Intact surplus cement bags returned from terminal canopy foundation pour",
        condition: "Sound, Clean & Fully Reusable (ጥሩ ሁኔታ)",
        items: [
          {
            itemNo: 1,
            code: "MAT-CEM-01",
            name: "Dangote Ordinary Portland Cement (OPC 42.5N)",
            uom: "Quintal",
            quantity: 25,
            unitPrice: 1450,
            totalPrice: 36250,
            remarks: "Surplus bags inspected sound, returned to warehouse stock",
          },
        ],
      },
    };

    setSelectedVoucher(sampleVouchers[modelType]);
  };

  return (
    <div className="space-y-5">
      {/* Executive Light-Surface ERP Header & Categorized Ethiopian MoF Voucher Drawer */}
      <div className="relative bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-5 sm:p-6">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white flex items-center justify-center shadow-sm shrink-0">
              <Warehouse className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  MoF Directive 43/2010 (Model 19–23)
                </span>
                <span className="text-slate-300 dark:text-slate-700">&bull;</span>
                <span>IFRS IAS 2 Moving Avg Cost</span>
                <span className="text-slate-300 dark:text-slate-700">&bull;</span>
                <span>PPA 433/2021 • ESA / ERA</span>
              </div>
              <h1 className="text-2xl sm:text-[26px] font-extrabold text-slate-900 dark:text-white tracking-tight mt-0.5">
                Inventory, Warehouse &amp; Materials Control
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                ማዕከላዊ የእቃ ግምጃ ቤት እና የንብረት ክምችት አስተዳደር &bull; Unified stock ledger, store vouchers, site requisitions, deliveries &amp; disposal
              </p>
            </div>
          </div>

          {/* Primary Clean Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              href="/materials/requests/new"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition-colors shadow-xs"
            >
              <Package className="w-3.5 h-3.5" />
              <span>+ New Requisition (MR)</span>
            </Link>

            <button
              type="button"
              onClick={() => setShowVoucherLibrary((prev) => !prev)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                showVoucherLibrary
                  ? "bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100 shadow-xs"
                  : "bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700"
              }`}
            >
              <FileText className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Official Forms &amp; Vouchers</span>
              <span className="px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                13
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-150 ${
                  showVoucherLibrary ? "rotate-180" : ""
                }`}
              />
            </button>

            <button
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              title="Export Valuation CSV"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Export CSV</span>
            </button>

            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              title="Print View"
            >
              <Printer className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
              <span>Print</span>
            </button>
          </div>
        </div>

        {/* Categorized Collapsible Forms & Vouchers Directory (Replaces Cluttered Rainbow Banner) */}
        {showVoucherLibrary && (
          <div className="mt-5 pt-5 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-4 animate-in fade-in duration-150">
            {/* Group 1: Legal Printable Vouchers */}
            <div className="rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 p-3.5 space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center justify-between">
                <span>MoF Model 19–23 Legal Prints</span>
                <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400">ISO 9001</span>
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {[
                  { href: "/materials/inventory/reports/model-19-siv", code: "Model 19", title: "SIV / የወጪ ሰነድ (Store Issue)" },
                  { href: "/materials/inventory/reports/model-20-srv", code: "Model 20", title: "SRV / የመመለሻ ሰነድ (Store Return)" },
                  { href: "/materials/inventory/reports/model-21-stv", code: "Model 21", title: "STV / የዝውውር ሰነድ (Inter-Store)" },
                  { href: "/materials/inventory/reports/model-22-grn", code: "Model 22", title: "GRN / ገቢ ደረሰኝ (Goods Receiving)" },
                  { href: "/materials/inventory/reports/of-023", code: "Model 23", title: "SAV / የማስተካከያ ሰነድ (Stock Audit)" },
                ].map((item) => (
                  <Link
                    key={item.href + item.code}
                    href={item.href}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-700/70 hover:border-emerald-400 dark:hover:border-emerald-600 text-xs transition-colors group"
                  >
                    <span className="font-semibold text-slate-700 dark:text-slate-200 group-hover:text-emerald-700 dark:group-hover:text-emerald-400 truncate">
                      {item.title}
                    </span>
                    <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0 ml-2">
                      {item.code}
                    </span>
                  </Link>
                ))}
              </div>
            </div>

            {/* Group 2: Statutory Excel & Compliance Dossiers */}
            <div className="rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 p-3.5 space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center justify-between">
                <span>Statutory Audit Dossiers</span>
                <span className="font-mono text-[10px] text-blue-600 dark:text-blue-400">OF/AGA/MAT</span>
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {[
                  { href: "/materials/inventory/reports/of-019", code: "OF-019", title: "Store Issue & Dispatch Dossier" },
                  { href: "/materials/inventory/reports/of-020", code: "OF-020", title: "Store Return & Restocking Dossier" },
                  { href: "/materials/inventory/reports/of-021", code: "OF-021", title: "Inter-Store Transfer Logistics" },
                  { href: "/materials/inventory/reports/of-022", code: "OF-022", title: "GRN & Consignment Dossier" },
                  { href: "/materials/inventory/reports/of-023", code: "OF-023", title: "Physical Reconciliation Ledger" },
                ].map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-700/70 hover:border-blue-400 dark:hover:border-blue-600 text-xs transition-colors group"
                  >
                    <span className="font-semibold text-slate-700 dark:text-slate-200 group-hover:text-blue-700 dark:group-hover:text-blue-400 truncate">
                      {item.title}
                    </span>
                    <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0 ml-2">
                      {item.code}
                    </span>
                  </Link>
                ))}
              </div>
            </div>

            {/* Group 3: Site Requisitions, Deliveries & Disposal */}
            <div className="rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 p-3.5 space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center justify-between">
                <span>Site Logistics &amp; Disposal</span>
                <span className="font-mono text-[10px] text-amber-600 dark:text-amber-400">PPPA / MD-01</span>
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {[
                  { href: "/materials/requests/reports/of-008", code: "OF-008", title: "Site Material Requisition (MR)" },
                  { href: "/materials/inventory/reports/daily-delivery", code: "OF-033", title: "Daily Delivery Receipt (ዕለታዊ ርክክብ)" },
                  { href: "/materials/disposal/reports/of-035", code: "OF-035", title: "Material Disposal Board (MD-01)" },
                ].map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-700/70 hover:border-amber-400 dark:hover:border-amber-600 text-xs transition-colors group"
                  >
                    <span className="font-semibold text-slate-700 dark:text-slate-200 group-hover:text-amber-700 dark:group-hover:text-amber-400 truncate">
                      {item.title}
                    </span>
                    <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0 ml-2">
                      {item.code}
                    </span>
                  </Link>
                ))}
              </div>
              <div className="pt-2 text-[11px] text-slate-500 dark:text-slate-400">
                Includes full bilingual 3-column bounded print templates &amp; authorization blocks.
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 4 Architectural Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 border-t-2 border-t-emerald-600 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Total Stock Valuation
            </span>
            <span className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2.5 text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white tracking-tight">
            {totalStockValuation.toLocaleString(undefined, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}{" "}
            <span className="text-xs font-semibold text-slate-400">ETB</span>
          </div>
          <div className="mt-2 text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>IAS 2 Perpetual Moving Avg</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 border-t-2 border-t-blue-600 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Managed Catalog SKUs
            </span>
            <span className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Package className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2.5 text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white tracking-tight">
            {summaryMetrics.totalItems}{" "}
            <span className="text-xs font-semibold text-slate-400">Active SKUs</span>
          </div>
          <div className="mt-2 text-xs text-blue-700 dark:text-blue-400 flex items-center gap-1.5 font-medium">
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span>Civil, Consumables &amp; Spares</span>
          </div>
        </div>

        <div
          className={`bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 border-t-2 p-5 shadow-xs ${
            lowStockCount > 0 ? "border-t-rose-500" : "border-t-teal-500"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Safety Buffer Alerts
            </span>
            <span
              className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                lowStockCount > 0
                  ? "bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400"
                  : "bg-teal-50 dark:bg-teal-950/50 text-teal-600 dark:text-teal-400"
              }`}
            >
              <AlertTriangle className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2.5 text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white tracking-tight">
            {lowStockCount}{" "}
            <span className="text-xs font-semibold text-slate-400">Below Reorder</span>
          </div>
          <div
            className={`mt-2 text-xs flex items-center gap-1.5 font-medium ${
              lowStockCount > 0
                ? "text-rose-600 dark:text-rose-400"
                : "text-teal-700 dark:text-teal-400"
            }`}
          >
            <TrendingDown className="w-3.5 h-3.5 shrink-0" />
            <span>{lowStockCount > 0 ? "Replenishment Attention Required" : "Healthy Buffer Across Depots"}</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 border-t-2 border-t-indigo-600 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Active Storage Depots
            </span>
            <span className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Warehouse className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2.5 text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white tracking-tight">
            {stores.length}{" "}
            <span className="text-xs font-semibold text-slate-400">Warehouse Sites</span>
          </div>
          <div className="mt-2 text-xs text-indigo-700 dark:text-indigo-400 flex items-center gap-1.5 font-medium">
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            <span>Central Kality &amp; Project Yards</span>
          </div>
        </div>
      </div>

      {/* Unified Store Movements & Voucher Action Workbench */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Store Operations &amp; Voucher Posting (MoF Model 19–23)</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <ManageCategoriesModal
              categories={categoryList}
              onChanged={(next) => setCategoryList(next)}
            />
            <AddMaterialModal
              stores={stores}
              categories={categoryList}
              onCategoryCreated={handleCategoryCreated}
            />
            <span className="text-slate-300 dark:text-slate-700 hidden md:inline mx-1">|</span>
            <span className="text-slate-400 hidden sm:inline mr-1">Quick Print:</span>
            {[
              { href: "/materials/inventory/reports/model-19-siv", label: "M-19 SIV" },
              { href: "/materials/inventory/reports/model-20-srv", label: "M-20 SRV" },
              { href: "/materials/inventory/reports/model-21-stv", label: "M-21 STV" },
              { href: "/materials/inventory/reports/model-22-grn", label: "M-22 GRN" },
              { href: "/materials/inventory/reports/of-023", label: "M-23 SAV" },
            ].map((q) => (
              <Link
                key={q.label}
                href={q.href}
                className="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-emerald-50 dark:bg-slate-800 dark:hover:bg-emerald-950/40 text-slate-600 hover:text-emerald-700 dark:text-slate-300 dark:hover:text-emerald-400 font-mono font-semibold transition-colors"
              >
                {q.label}
              </Link>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2.5">
          <ReceiveGoodsFromPOModal stores={stores} approvedPurchaseOrders={approvedPurchaseOrders} />
          <ReceiveGoodsModal stores={stores} materials={materials} />
          <IssueMaterialModal stores={stores} materials={materials} projects={projects} />
          <TransferMaterialModal stores={stores} materials={materials} />
          <ReturnMaterialModal stores={stores} materials={materials} projects={projects} />
          <ReconcileStockModal stores={stores} materials={materials} />
        </div>
      </div>

      {/* Sleek Single-Row Enterprise Workspace Navigation Tabs */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs px-3 pt-2 overflow-x-auto">
        <div className="flex items-center gap-1 min-w-max">
          {[
            { id: "stock", label: "Stock & Valuation", count: filteredMaterials.length, icon: Package },
            { id: "vouchers", label: "Vouchers M-19–23", count: transactions.length, icon: ArrowRightLeft },
            { id: "requests", label: "Requisitions OF-008", count: materialRequests.length, icon: ClipboardCheck },
            { id: "deliveries", label: "Deliveries OF-033", count: deliveryTotalCount, icon: Truck },
            { id: "catalog", label: "SKU Catalog", count: materials.length, icon: Layers },
            { id: "disposal", label: "Disposal MD-01", count: disposalRecords.length, icon: Trash2 },
            { id: "reorder", label: "Reorder & EOQ", count: lowStockCount, icon: BarChart3 },
            { id: "stores", label: "Depots", count: stores.length, icon: Warehouse },
            { id: "critical", label: "Plant Consumables", icon: Scale },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => selectTab(tab.id as InventoryTabKey)}
                className={`inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold border-b-2 transition-all cursor-pointer whitespace-nowrap rounded-t-lg ${
                  isActive
                    ? "border-emerald-600 text-emerald-700 dark:text-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/20 font-bold"
                    : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800/60"
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 ${
                    isActive ? "text-emerald-600 dark:text-emerald-400" : "text-slate-400"
                  }`}
                />
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                      isActive
                        ? "bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: PERPETUAL STOCK & VALUATION REGISTER */}
      {activeTab === "stock" && (
        <div className="space-y-4">
          {/* Real-time Filter Bar */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
              {/* Search Box */}
              <div className="relative flex-1 max-w-xs">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search SKU code, material name, or depot..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* Category Pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                      selectedCategory === cat
                        ? "bg-slate-900 dark:bg-emerald-600 text-white shadow-2xs"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                    }`}
                  >
                    {cat === "ALL" ? "All Categories" : cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Right Controls: Store Selector, Health Filter, View Toggle */}
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Store Selector */}
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-gray-500 font-medium">Depot:</span>
                <select
                  value={selectedStore}
                  onChange={(e) => setSelectedStore(e.target.value)}
                  className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                >
                  <option value="ALL">All Depots</option>
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Stock Health Filter */}
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-gray-500 font-medium">Health:</span>
                <select
                  value={stockHealthFilter}
                  onChange={(e) => setStockHealthFilter(e.target.value as any)}
                  className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                >
                  <option value="ALL">All Health</option>
                  <option value="LOW">Low Stock Alert</option>
                  <option value="NORMAL">Adequate Stock</option>
                  <option value="OUT">Out of Stock</option>
                </select>
              </div>

              {/* UOM Selector */}
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-gray-500 font-medium">UoM:</span>
                <select
                  value={selectedUom}
                  onChange={(e) => setSelectedUom(e.target.value)}
                  className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                >
                  <option value="ALL">All UoMs</option>
                  {uoms.filter((u) => u !== "ALL").map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>

              {/* Reset Filters (when any active) */}
              {(selectedCategory !== "ALL" || selectedStore !== "ALL" || selectedUom !== "ALL" || stockHealthFilter !== "ALL" || searchQuery.trim() !== "") && (
                <button
                  onClick={() => {
                    setSelectedCategory("ALL");
                    setSelectedStore("ALL");
                    setSelectedUom("ALL");
                    setStockHealthFilter("ALL");
                    setSearchQuery("");
                  }}
                  className="px-2.5 py-1 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg border border-rose-200 dark:border-rose-900/50 transition-colors"
                >
                  Reset Filters
                </button>
              )}

              {/* View Toggle */}
              <div className="flex items-center rounded-lg border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 p-0.5">
                <button
                  onClick={() => setViewMode("table")}
                  className={`p-1 rounded-md transition-colors ${
                    viewMode === "table"
                      ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-2xs"
                      : "text-gray-500 hover:text-gray-700 dark:text-gray-400"
                  }`}
                  title="Table View"
                >
                  <List className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setViewMode("cards")}
                  className={`p-1 rounded-md transition-colors ${
                    viewMode === "cards"
                      ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-2xs"
                      : "text-gray-500 hover:text-gray-700 dark:text-gray-400"
                  }`}
                  title="Cards View"
                >
                  <Grid className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* TABLE VIEW */}
          {viewMode === "table" && (
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-slate-800">
                  <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 dark:text-gray-400">
                    <tr>
                      <th className="py-3 px-4 text-left font-semibold">SKU Code & Material Spec</th>
                      <th className="py-3 px-4 text-left font-semibold">Category</th>
                      <th className="py-3 px-4 text-right font-semibold">Standard Unit Cost</th>
                      <th className="py-3 px-4 text-right font-semibold">Total Stock on Hand</th>
                      <th className="py-3 px-4 text-right font-semibold">Total Valuation (ETB)</th>
                      <th className="py-3 px-4 text-center font-semibold">Reorder Buffer</th>
                      <th className="py-3 px-4 text-center font-semibold">Stock Health</th>
                      <th className="py-3 px-4 text-right font-semibold">Depots</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                    {filteredMaterials.map((mat) => {
                      const totalQty = mat.inventory.reduce(
                        (acc, inv) => acc + inv.quantityOnHand,
                        0
                      );
                      const totalReorder = mat.inventory.reduce(
                        (acc, inv) => acc + inv.reorderLevel,
                        0
                      ) || 20;
                      const unitCost = mat.unitCost;
                      const totalVal = totalQty * unitCost;
                      const isOutOfStock = totalQty === 0;
                      const isLow = totalQty > 0 && totalQty <= totalReorder;
                      const isExpanded = !!expandedMaterial[mat.id];

                      return (
                        <React.Fragment key={mat.id}>
                          <tr className="hover:bg-gray-50/60 dark:hover:bg-slate-850/60 transition-colors">
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-2">
                                <span className="font-mono font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-1.5 py-0.5 rounded border border-blue-200 dark:border-blue-900">
                                  {mat.code}
                                </span>
                                <div>
                                  <span className="font-bold text-gray-900 dark:text-white block">
                                    {mat.name}
                                  </span>
                                  <span className="text-[10px] text-gray-400">
                                    UOM: {mat.uom}
                                  </span>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-4 text-gray-600 dark:text-gray-400">
                              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-gray-100 dark:bg-slate-800">
                                {mat.category}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-medium text-gray-700 dark:text-gray-300">
                              {unitCost.toLocaleString(undefined, {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}{" "}
                              ETB
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-bold text-gray-900 dark:text-white">
                              {totalQty.toLocaleString()}{" "}
                              <span className="text-gray-400 font-normal">{mat.uom}</span>
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                              {totalVal.toLocaleString(undefined, {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}{" "}
                              ETB
                            </td>
                            <td className="py-3 px-4 text-center font-mono text-gray-500 dark:text-gray-400">
                              {totalReorder.toLocaleString()} {mat.uom}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <StatusBadge
                                status={
                                  isOutOfStock
                                    ? "Out of Stock"
                                    : isLow
                                    ? "Low Stock"
                                    : "In Stock"
                                }
                              />
                            </td>
                            <td className="py-3 px-4 text-right">
                              <button
                                onClick={() => toggleExpand(mat.id)}
                                className="inline-flex items-center text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                              >
                                {mat.inventory.length} Depots{" "}
                                {isExpanded ? (
                                  <ChevronDown className="w-3.5 h-3.5 ml-0.5" />
                                ) : (
                                  <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
                                )}
                              </button>
                            </td>
                          </tr>

                          {/* Expanded Depot Sub-table Breakdown */}
                          {isExpanded && (
                            <tr className="bg-gray-50/70 dark:bg-slate-950/70 border-b border-gray-200 dark:border-slate-800">
                              <td colSpan={8} className="py-3 px-8">
                                <div className="space-y-2">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                                      Per-Depot Bin Card Distribution for {mat.code} ({mat.name}):
                                    </span>
                                    <span className="text-[10px] text-gray-400">
                                      Total Active Storage Locations: {mat.inventory.length}
                                    </span>
                                  </div>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
                                    {mat.inventory.map((inv) => {
                                      const invVal = inv.quantityOnHand * unitCost;
                                      const depotLow = inv.quantityOnHand <= inv.reorderLevel;
                                      return (
                                        <div
                                          key={inv.id}
                                          className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-gray-200 dark:border-slate-800 text-xs space-y-1 shadow-2xs"
                                        >
                                          <div className="flex items-start justify-between">
                                            <div>
                                              <span className="font-semibold text-gray-800 dark:text-gray-200 block truncate max-w-[140px]">
                                                {inv.store.name}
                                              </span>
                                              <span className="text-[10px] text-gray-400 flex items-center gap-0.5">
                                                <MapPin className="w-2.5 h-2.5" />
                                                {inv.store.location || "Central Yard"}
                                              </span>
                                            </div>
                                            <span
                                              className={`px-1.5 py-0.2 rounded text-[9px] font-bold border ${
                                                depotLow
                                                  ? "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300"
                                                  : "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300"
                                              }`}
                                            >
                                              {depotLow ? "Low" : "OK"}
                                            </span>
                                          </div>
                                          <div className="pt-1.5 border-t border-gray-100 dark:border-slate-800 flex justify-between items-baseline">
                                            <span className="text-[10px] text-gray-500">Balance:</span>
                                            <span className="font-mono font-bold text-gray-900 dark:text-white">
                                              {inv.quantityOnHand.toLocaleString()} {mat.uom}
                                            </span>
                                          </div>
                                          <div className="flex justify-between items-baseline text-[10px]">
                                            <span className="text-gray-400">Valuation:</span>
                                            <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                                              {invVal.toLocaleString(undefined, {
                                                maximumFractionDigits: 0,
                                              })}{" "}
                                              ETB
                                            </span>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}

                    {filteredMaterials.length === 0 && (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-gray-400 text-xs">
                          No material inventory found matching your current filter criteria.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* CARDS VIEW */}
          {viewMode === "cards" && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredMaterials.map((mat) => {
                const totalQty = mat.inventory.reduce(
                  (acc, inv) => acc + inv.quantityOnHand,
                  0
                );
                const totalReorder = mat.inventory.reduce(
                  (acc, inv) => acc + inv.reorderLevel,
                  0
                ) || 20;
                const totalVal = totalQty * mat.unitCost;
                const isOutOfStock = totalQty === 0;
                const isLow = totalQty > 0 && totalQty <= totalReorder;

                return (
                  <div
                    key={mat.id}
                    className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-mono font-bold text-xs text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-900">
                          {mat.code}
                        </span>
                        {isOutOfStock ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
                            Out of Stock
                          </span>
                        ) : isLow ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-300 dark:bg-amber-950/60 dark:text-amber-300">
                            Low Buffer
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300">
                            Adequate
                          </span>
                        )}
                      </div>

                      <h3 className="text-sm font-bold text-gray-900 dark:text-white mt-2 leading-snug">
                        {mat.name}
                      </h3>
                      <span className="text-[10px] text-gray-400 font-medium">
                        Category: {mat.category} • UOM: {mat.uom}
                      </span>

                      {/* Stock metrics grid */}
                      <div className="grid grid-cols-2 gap-2 mt-3 p-2.5 bg-gray-50 dark:bg-slate-850 rounded-lg text-xs">
                        <div>
                          <span className="text-gray-400 block text-[10px]">Total Balance</span>
                          <span className="font-mono font-bold text-gray-900 dark:text-white">
                            {totalQty.toLocaleString()} {mat.uom}
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-400 block text-[10px]">Total Value</span>
                          <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                            {totalVal.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-400 block text-[10px]">Standard Cost</span>
                          <span className="font-mono font-semibold text-gray-700 dark:text-gray-300">
                            {mat.unitCost.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-400 block text-[10px]">Reorder Point</span>
                          <span className="font-mono font-semibold text-gray-700 dark:text-gray-300">
                            {totalReorder.toLocaleString()} {mat.uom}
                          </span>
                        </div>
                      </div>

                      {/* Store tags */}
                      <div className="mt-3 flex flex-wrap gap-1">
                        {mat.inventory.map((inv) => (
                          <span
                            key={inv.id}
                            className="px-2 py-0.5 rounded text-[9px] font-medium bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-400"
                          >
                            {inv.store.name.split(" ")[0]}: {inv.quantityOnHand.toLocaleString()}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: WAREHOUSE VOUCHERS AUDIT LEDGER */}
      {activeTab === "vouchers" && (
        <div className="space-y-4">
          {/* Official Store Voucher Quick-Print Studio Banner */}
          <div className="bg-gradient-to-r from-slate-900 via-slate-850 to-blue-950 text-white p-4 sm:p-5 rounded-2xl shadow-md border border-slate-800">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-blue-600/30 rounded-xl text-blue-400 border border-blue-500/30 shadow-xs">
                  <FileText className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-white tracking-tight">
                      Official Store Issue & Receiving Vouchers Studio
                    </h3>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-400/20 text-amber-300 border border-amber-400/30">
                      MOF & PPPA Directive 43/2010
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Authentic bilingual (Amharic & English) A4 printable store vouchers with digital stamps, Ethiopian calendar dates (ዓ.ም), and 4-party sign-offs.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-300">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Statutory Warehouse Audit Standard</span>
                </div>
                <Link
                  href="/finance/closing"
                  className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 transition flex items-center gap-1.5 font-bold"
                >
                  <Lock className="w-3.5 h-3.5" /> Stock Count &amp; Freeze (Admin) &rarr;
                </Link>
              </div>
            </div>

            {/* Quick 1-Click Voucher Model Templates */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
              {/* Model 22 / 19: GRN */}
              <div className="p-3 bg-white/5 hover:bg-emerald-950/40 border border-emerald-500/30 hover:border-emerald-500 rounded-xl transition-all flex flex-col justify-between group">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      GRN • ገቢ ደረሰኝ
                    </span>
                    <Printer className="w-3.5 h-3.5 text-emerald-400 group-hover:scale-110 transition-transform" />
                  </div>
                  <div className="font-bold text-xs text-white group-hover:text-emerald-300 transition-colors">
                    Goods Receiving Note (Model 22)
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    Physical Delivery Intake against PO
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-2 pt-2 border-t border-emerald-500/20">
                  <button
                    onClick={() => openSampleModelVoucher("GRN")}
                    className="text-[11px] font-semibold text-emerald-300 hover:text-white underline cursor-pointer"
                  >
                    Quick Preview
                  </button>
                  <span className="text-slate-600">•</span>
                  <Link
                    href="/materials/inventory/reports/model-22-grn"
                    className="text-[11px] font-bold text-emerald-400 hover:text-emerald-200"
                  >
                    Official Report &rarr;
                  </Link>
                </div>
              </div>

              {/* Model 19 / 20: SIV */}
              <div className="p-3 bg-white/5 hover:bg-rose-950/40 border border-rose-500/30 hover:border-rose-500 rounded-xl transition-all flex flex-col justify-between group">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                      SIV • የወጪ ሰነድ
                    </span>
                    <Printer className="w-3.5 h-3.5 text-rose-400 group-hover:scale-110 transition-transform" />
                  </div>
                  <div className="font-bold text-xs text-white group-hover:text-rose-300 transition-colors">
                    Store Issue Voucher (Model 19)
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    Outward Deduction to Construction Site
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-2 pt-2 border-t border-rose-500/20">
                  <button
                    onClick={() => openSampleModelVoucher("SIV")}
                    className="text-[11px] font-semibold text-rose-300 hover:text-white underline cursor-pointer"
                  >
                    Quick Preview
                  </button>
                  <span className="text-slate-600">•</span>
                  <Link
                    href="/materials/inventory/reports/model-19-siv"
                    className="text-[11px] font-bold text-rose-400 hover:text-rose-200"
                  >
                    Official Report &rarr;
                  </Link>
                </div>
              </div>

              {/* Model 21: ISTV */}
              <div className="p-3 bg-white/5 hover:bg-blue-950/40 border border-blue-500/30 hover:border-blue-500 rounded-xl transition-all flex flex-col justify-between group">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                      STV • የዝውውር ሰነድ
                    </span>
                    <Printer className="w-3.5 h-3.5 text-blue-400 group-hover:scale-110 transition-transform" />
                  </div>
                  <div className="font-bold text-xs text-white group-hover:text-blue-300 transition-colors">
                    Inter-Store Transfer (Model 21)
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    Inter-Depot Movement &amp; Waybill Pass
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-2 pt-2 border-t border-blue-500/20">
                  <button
                    onClick={() => openSampleModelVoucher("ISTV")}
                    className="text-[11px] font-semibold text-blue-300 hover:text-white underline cursor-pointer"
                  >
                    Quick Preview
                  </button>
                  <span className="text-slate-600">•</span>
                  <Link
                    href="/materials/inventory/reports/model-21-stv"
                    className="text-[11px] font-bold text-blue-400 hover:text-blue-200"
                  >
                    Official Report &rarr;
                  </Link>
                </div>
              </div>

              {/* Model 20 / 22: SRV */}
              <div className="p-3 bg-white/5 hover:bg-purple-950/40 border border-purple-500/30 hover:border-purple-500 rounded-xl transition-all flex flex-col justify-between group">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                      SRV • የመመለሻ ደረሰኝ
                    </span>
                    <Printer className="w-3.5 h-3.5 text-purple-400 group-hover:scale-110 transition-transform" />
                  </div>
                  <div className="font-bold text-xs text-white group-hover:text-purple-300 transition-colors">
                    Store Return Voucher (Model 20)
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    Site Surplus Inward Restocking
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-2 pt-2 border-t border-purple-500/20">
                  <button
                    onClick={() => openSampleModelVoucher("SRV")}
                    className="text-[11px] font-semibold text-purple-300 hover:text-white underline cursor-pointer"
                  >
                    Quick Preview
                  </button>
                  <span className="text-slate-600">•</span>
                  <Link
                    href="/materials/inventory/reports/model-20-srv"
                    className="text-[11px] font-bold text-purple-400 hover:text-purple-200"
                  >
                    Official Report &rarr;
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Voucher Filter Bar */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { label: "All Vouchers", type: "ALL" },
                { label: "Goods Receiving (GRN - Model 19)", type: "GRN" },
                { label: "Store Issue (SIV - Model 20)", type: "SIV" },
                { label: "Inter-Store Transfer (ISTV - Model 21)", type: "ISTV" },
                { label: "Store Return (SRV - Model 22)", type: "SRV" },
              ].map((item) => (
                <button
                  key={item.type}
                  onClick={() => setVoucherTypeFilter(item.type)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    voucherTypeFilter === item.type
                      ? "bg-blue-600 text-white shadow-2xs"
                      : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search voucher #, ref, or memo..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Vouchers Table */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-200 dark:border-slate-800 bg-gray-50/70 dark:bg-slate-950 flex justify-between items-center">
              <div>
                <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                  Perpetual Store Voucher Audit Trail
                </h3>
                <p className="text-[10px] text-gray-500 dark:text-gray-400">
                  Compliant with Ministry of Finance & PPPA Directive 43/2010 Store Registers &bull; Click any voucher to preview & print official A4 document
                </p>
              </div>
              <span className="text-xs font-mono font-bold text-gray-500 dark:text-gray-400">
                {filteredTransactions.length} Vouchers Recorded
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-slate-800">
                <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 dark:text-gray-400">
                  <tr>
                    <th className="py-3 px-4 text-left font-semibold">Voucher Type & No.</th>
                    <th className="py-3 px-4 text-left font-semibold">Date</th>
                    <th className="py-3 px-4 text-left font-semibold">Material Item & SKU</th>
                    <th className="py-3 px-4 text-right font-semibold">Quantity</th>
                    <th className="py-3 px-4 text-right font-semibold">Unit Price</th>
                    <th className="py-3 px-4 text-right font-semibold">Total Value (ETB)</th>
                    <th className="py-3 px-4 text-left font-semibold">Source / Receiving Store</th>
                    <th className="py-3 px-4 text-left font-semibold">Project Destination</th>
                    <th className="py-3 px-4 text-left font-semibold">Narration / References</th>
                    <th className="py-3 px-4 text-center font-semibold">Official Document</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {filteredTransactions.map((tx) => {
                    const lineVal = tx.quantity * tx.unitPrice;
                    const destStoreName = tx.destinationStoreId
                      ? storeMap.get(tx.destinationStoreId)
                      : null;

                    return (
                      <tr
                        key={tx.id}
                        className="hover:bg-gray-50/60 dark:hover:bg-slate-850/60 transition-colors"
                      >
                        <td className="py-3 px-4">
                          <button
                            onClick={() => openVoucherFromTx(tx)}
                            className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-bold border hover:opacity-80 transition-opacity cursor-pointer text-left ${getVoucherBadgeClass(
                              tx.voucherType
                            )}`}
                            title="Click to preview & print official Model voucher"
                          >
                            {tx.voucherType} • {tx.voucherNo}
                          </button>
                        </td>
                        <td className="py-3 px-4 text-gray-600 dark:text-gray-400 font-mono">
                          {formatDeterministicDate(tx.date)}
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-semibold text-gray-900 dark:text-white block">
                            {tx.material.name}
                          </span>
                          <span className="text-[10px] text-gray-400 font-mono">
                            {tx.material.code}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold">
                          <span
                            className={
                              tx.voucherType === "SIV"
                                ? "text-rose-600 dark:text-rose-400"
                                : "text-emerald-600 dark:text-emerald-400"
                            }
                          >
                            {tx.voucherType === "SIV" ? "-" : "+"}
                            {tx.quantity.toLocaleString()} {tx.material.uom}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-medium text-gray-700 dark:text-gray-300">
                          {tx.unitPrice > 0
                            ? `${tx.unitPrice.toLocaleString(undefined, {
                                minimumFractionDigits: 2,
                              })} ETB`
                            : "-"}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-gray-900 dark:text-white">
                          {lineVal > 0
                            ? `${lineVal.toLocaleString(undefined, {
                                minimumFractionDigits: 2,
                              })} ETB`
                            : "-"}
                        </td>
                        <td className="py-3 px-4 text-gray-700 dark:text-gray-300">
                          <div>
                            <span>{tx.store ? tx.store.name : "Central Depot"}</span>
                            {destStoreName && (
                              <div className="text-[10px] text-blue-600 dark:text-blue-400 font-semibold flex items-center gap-0.5 mt-0.5">
                                &rarr; {destStoreName}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-gray-700 dark:text-gray-300">
                          {tx.project ? (
                            <div>
                              <span className="font-mono font-semibold text-[10px] text-blue-600 dark:text-blue-400 block">
                                {tx.project.code}
                              </span>
                              <span className="truncate max-w-[150px] block">
                                {tx.project.name}
                              </span>
                            </div>
                          ) : (
                            <span className="text-gray-400 italic">Warehouse Stock</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-gray-500 dark:text-gray-400 max-w-xs truncate">
                          {tx.remarks || "-"}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <ViewInventoryTransactionModal transaction={tx} />
                            <EditInventoryTransactionModal transaction={tx} projects={projects} />
                            <button
                              onClick={() => openVoucherFromTx(tx)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-[10px] font-bold shadow-2xs transition-colors cursor-pointer group whitespace-nowrap"
                              title="Preview & Print Official Store Voucher (Directive 43/2010)"
                            >
                              <FileText className="w-3 h-3 group-hover:scale-110 transition-transform text-blue-600 dark:text-blue-400" />
                              <span>Model {getModelNo(tx.voucherType)}</span>
                            </button>
                            <DeleteInventoryTransactionButton
                              transactionId={tx.id}
                              voucherNo={tx.voucherNo}
                              voucherType={tx.voucherType}
                              materialName={tx.material.name}
                              quantity={tx.quantity}
                              uom={tx.material.uom}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}

                  {filteredTransactions.length === 0 && (
                    <tr>
                      <td colSpan={10} className="py-8 text-center text-gray-400 text-xs">
                        No warehouse vouchers found matching the selected filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SAFETY STOCK & REORDER ANALYTICS (EOQ) */}
      {activeTab === "reorder" && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                  Safety Buffer & Economic Order Quantity (EOQ) Analysis
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Calculates dynamic lead times, consumption velocity, safety buffers, and optimal order quantities under Ethiopian market conditions.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                  Lead Time: 7 - 45 Days
                </span>
                <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-300 dark:border-blue-800">
                  Annual Holding Cost: 18%
                </span>
              </div>
            </div>

            <div className="overflow-x-auto mt-4">
              <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-slate-800">
                <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 dark:text-gray-400">
                  <tr>
                    <th className="py-3 px-4 text-left font-semibold">SKU & Item Spec</th>
                    <th className="py-3 px-4 text-center font-semibold">Category</th>
                    <th className="py-3 px-4 text-right font-semibold">Avg. Monthly Usage</th>
                    <th className="py-3 px-4 text-center font-semibold">Replenishment Lead Time</th>
                    <th className="py-3 px-4 text-right font-semibold">Safety Buffer (SS)</th>
                    <th className="py-3 px-4 text-right font-semibold">Reorder Point (ROP)</th>
                    <th className="py-3 px-4 text-right font-semibold">Current Balance</th>
                    <th className="py-3 px-4 text-center font-semibold">Risk Rating</th>
                    <th className="py-3 px-4 text-center font-semibold">Procurement Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {materials.map((mat) => {
                    const totalQty = mat.inventory.reduce(
                      (acc, inv) => acc + inv.quantityOnHand,
                      0
                    );
                    const totalReorder = mat.inventory.reduce(
                      (acc, inv) => acc + inv.reorderLevel,
                      0
                    ) || 20;

                    // Lead time logic based on category
                    const leadDays =
                      mat.category === "Construction"
                        ? 7
                        : mat.category === "Consumable"
                        ? 14
                        : 30;

                    // Simulated monthly usage
                    const monthlyUsage =
                      mat.category === "Construction"
                        ? totalReorder * 2.5
                        : mat.category === "Consumable"
                        ? totalReorder * 1.8
                        : totalReorder * 1.2;

                    const safetyBuffer = Math.round(totalReorder * 0.4);
                    const rop = totalReorder;
                    const isCritical = totalQty <= safetyBuffer;
                    const isModerate = totalQty > safetyBuffer && totalQty <= rop;

                    return (
                      <tr
                        key={mat.id}
                        className="hover:bg-gray-50/60 dark:hover:bg-slate-850/60 transition-colors"
                      >
                        <td className="py-3 px-4">
                          <span className="font-mono font-bold text-blue-600 dark:text-blue-400 block">
                            {mat.code}
                          </span>
                          <span className="font-semibold text-gray-900 dark:text-white">
                            {mat.name}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center text-gray-500">
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-gray-100 dark:bg-slate-800">
                            {mat.category}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold text-gray-800 dark:text-gray-200">
                          {Math.round(monthlyUsage).toLocaleString()} {mat.uom}
                        </td>
                        <td className="py-3 px-4 text-center font-mono text-gray-600 dark:text-gray-400">
                          {leadDays} Days
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-amber-600 dark:text-amber-400 font-semibold">
                          {safetyBuffer.toLocaleString()} {mat.uom}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-blue-600 dark:text-blue-400">
                          {rop.toLocaleString()} {mat.uom}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-gray-900 dark:text-white">
                          {totalQty.toLocaleString()} {mat.uom}
                        </td>
                        <td className="py-3 px-4 text-center">
                          {totalQty === 0 ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
                              STOCKOUT
                            </span>
                          ) : isCritical ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-300 dark:bg-rose-950/60 dark:text-rose-300">
                              CRITICAL
                            </span>
                          ) : isModerate ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-300 dark:bg-amber-950/60 dark:text-amber-300">
                              WATCHLIST
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300">
                              HEALTHY
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center">
                          {totalQty <= rop ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-[10px] text-rose-600 dark:text-rose-400">
                              <ArrowUpRight className="w-3 h-3" /> Issue Requisition
                            </span>
                          ) : (
                            <span className="text-[10px] text-gray-400">Buffer OK</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: DEPOTS & STATUTORY STORE ADMINISTRATION */}
      {activeTab === "stores" && (
        <div className="space-y-6">
          {/* Depots Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {stores.map((s) => {
              const storeInventories = materials.flatMap((m) =>
                m.inventory
                  .filter((inv) => inv.store.id === s.id)
                  .map((inv) => ({
                    material: m,
                    quantity: inv.quantityOnHand,
                    val: inv.quantityOnHand * m.unitCost,
                  }))
              );

              const storeTotalValue = storeInventories.reduce(
                (sum, i) => sum + i.val,
                0
              );

              return (
                <div
                  key={s.id}
                  className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs p-5 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
                          <Warehouse className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="text-base font-bold text-gray-900 dark:text-white">
                            {s.name}
                          </h3>
                          <div className="flex items-center gap-1 text-xs text-gray-500 mt-0.5">
                            <MapPin className="w-3.5 h-3.5 text-gray-400" />
                            <span>{s.location || "Regional Logistics Depot"}</span>
                          </div>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                        Active Depot
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 mt-4 p-3 bg-gray-50 dark:bg-slate-850 rounded-xl text-xs">
                      <div>
                        <span className="text-gray-400 block uppercase text-[10px]">
                          Stocked SKUs
                        </span>
                        <span className="font-mono font-bold text-gray-900 dark:text-white">
                          {storeInventories.length} Items Stocked
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-400 block uppercase text-[10px]">
                          Store Valuation
                        </span>
                        <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          {storeTotalValue.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}{" "}
                          ETB
                        </span>
                      </div>
                    </div>

                    {/* Top stocked items in this depot */}
                    <div className="mt-4 space-y-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                        Primary Material Reserves:
                      </span>
                      {storeInventories.slice(0, 4).map((item) => (
                        <div
                          key={item.material.id}
                          className="flex justify-between items-center text-xs py-1 border-b border-gray-100 dark:border-slate-800 last:border-none"
                        >
                          <span className="text-gray-700 dark:text-gray-300 truncate max-w-[200px]">
                            {item.material.name}
                          </span>
                          <span className="font-mono font-bold text-gray-900 dark:text-white">
                            {item.quantity.toLocaleString()} {item.material.uom}
                          </span>
                        </div>
                      ))}

                      {storeInventories.length === 0 && (
                        <span className="text-xs text-gray-400 italic">
                          No active stock allocated to this depot yet.
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Statutory Warehouse Accounting & Ethiopian Commercial Standards */}
          <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center gap-2 font-bold text-gray-900 dark:text-white text-sm">
              <Scale className="w-4 h-4 text-blue-600" />
              <span>Statutory Warehouse Administration & Inventory Governance Framework</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-gray-200 dark:border-slate-800 space-y-1.5">
                <span className="font-bold text-blue-600 dark:text-blue-400 block">
                  1. PPPA Directive No. 43/2010 Store Registers
                </span>
                <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                  The Enterprise complies with the <strong>Public Property Administration and Store Directive</strong>. 
                  Every physical movement requires mandatory standard vouchers: <strong>Model 19 (GRN)</strong> for supplier delivery verification against PO, 
                  <strong>Model 20 (SIV)</strong> for site disbursements signed by Resident Engineers, 
                  <strong>Model 21 (ISTV)</strong> for haulage between depots, and <strong>Model 22 (SRV)</strong> for site surplus returns.
                </p>
              </div>

              <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-gray-200 dark:border-slate-800 space-y-1.5">
                <span className="font-bold text-emerald-600 dark:text-emerald-400 block">
                  2. IAS 2 (Inventories) Valuation & Moving Cost
                </span>
                <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                  Perpetual inventory records follow the <strong>Weighted-Average Cost Formula</strong> under IAS 2. 
                  Valuation includes all purchase costs, freight haulage, customs duties, and direct handling, 
                  strictly excluding abnormal waste, financing charges, and non-production storage costs.
                </p>
              </div>

              <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-gray-200 dark:border-slate-800 space-y-1.5">
                <span className="font-bold text-amber-600 dark:text-amber-400 block">
                  3. Annual Physical Stock Count & Reconciliation
                </span>
                <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                  Mandatory fiscal year-end physical inventory verification by an independent count committee. 
                  Variances exceeding <strong>0.5%</strong> for bulk civil supplies (cement/aggregates) or <strong>0.0%</strong> for serialized plant parts 
                  trigger formal storekeeper inquiry and Board write-off sanctioning under Ministry of Finance audit standards.
                </p>
              </div>

              <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-gray-200 dark:border-slate-800 space-y-1.5">
                <span className="font-bold text-indigo-600 dark:text-indigo-400 block">
                  4. Quality Control & ERA Specification Storage Limits
                </span>
                <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                  Strict compliance with <strong>ERA Standard Technical Specifications 2013 (Division 1000)</strong>: 
                  Bagged cement cannot be stacked &gt;10 bags high and requires mandatory laboratory re-testing if stored &gt;3 months. 
                  High-yield rebar must be elevated on timber bolsters to prevent soil moisture corrosion.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: CRITICAL FLEET CONSUMABLES & PHYSICAL RECONCILIATION HUB */}
      {activeTab === "critical" && (
        <div className="space-y-6">
          {/* Hero Banner */}
          <div className="bg-gradient-to-r from-slate-900 via-teal-950 to-slate-900 text-white p-5 rounded-2xl shadow-md border border-teal-900/60">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-teal-500/20 rounded-xl border border-teal-500/30 text-teal-400">
                  <Scale className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold">
                      Critical Consumables Balance & Reconciliation Hub (የወሳኝ ፍጆታ ዕቃዎች ማዕከል)
                    </h2>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-500/20 text-teal-300 border border-teal-500/30">
                      Model 23 / SAV
                    </span>
                  </div>
                  <p className="text-xs text-gray-300 mt-0.5">
                    Physical stock-taking telemetry, high-turnover consumables tracking, and discrepancy adjustment under Ministry of Finance Directive 43/2010 and IAS 2.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => {
                    setReconcileTarget(null);
                    setIsReconcileModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                >
                  <Scale className="w-4 h-4" />
                  <span>Reconcile Stock (Model 23)</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-3 text-[11px] text-gray-300">
              <div className="flex items-center gap-2">
                <Fuel className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  <strong>Gas Oil:</strong> EPSE 0.5% statutory handling & evaporation loss allowance.
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-blue-400 shrink-0" />
                <span>
                  <strong>Radial Tires:</strong> Field wear & puncture write-off vouchers (HOWO/CAT/Loader).
                </span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  <strong>Radiator Caps:</strong> Scheduled PM 500-hr seal fatigue replacement protocol.
                </span>
              </div>
            </div>
          </div>

          {/* 4 Critical Consumable KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  Gas Oil / Diesel Reserves
                </span>
                <span className="p-2 rounded-lg bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400">
                  <Fuel className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-2 text-xl font-bold font-mono text-gray-900 dark:text-white">
                {totalFuelLiters.toLocaleString()}{" "}
                <span className="text-xs font-normal text-gray-500">Liters</span>
              </div>
              <p className="mt-1 text-xs text-amber-600 dark:text-amber-400 font-medium">
                Bulk storage tanks & site bowsers
              </p>
            </div>

            <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  Fleet Radial Tires
                </span>
                <span className="p-2 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
                  <Truck className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-2 text-xl font-bold font-mono text-gray-900 dark:text-white">
                {totalTiresCount.toLocaleString()}{" "}
                <span className="text-xs font-normal text-gray-500">Tires on Hand</span>
              </div>
              <p className="mt-1 text-xs text-blue-600 dark:text-blue-400 font-medium">
                12.00R20, 14.00-24, 23.5-25, 4x4
              </p>
            </div>

            <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  Radiator Pressure Caps
                </span>
                <span className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400">
                  <Package className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-2 text-xl font-bold font-mono text-gray-900 dark:text-white">
                {totalCapsCount.toLocaleString()}{" "}
                <span className="text-xs font-normal text-gray-500">Units in Buffer</span>
              </div>
              <p className="mt-1 text-xs text-indigo-600 dark:text-indigo-400 font-medium">
                0.9 Bar & 1.1 Bar Heavy Duty
              </p>
            </div>

            <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  Reconciliation Vouchers
                </span>
                <span className="p-2 rounded-lg bg-teal-50 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400">
                  <Scale className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-2 text-xl font-bold font-mono text-teal-600 dark:text-teal-400">
                {savTransactions.length}{" "}
                <span className="text-xs font-normal text-gray-500">SAV Posted</span>
              </div>
              <p className="mt-1 text-xs text-teal-600 dark:text-teal-400 font-medium">
                Physical audit adjustments
              </p>
            </div>
          </div>

          {/* Quick Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-gray-50 dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800">
            <div className="flex items-center gap-1.5 p-1 bg-gray-200/70 dark:bg-slate-800 rounded-lg">
              <button
                onClick={() => setCriticalFilter("ALL")}
                className={`px-3 py-1 rounded text-xs font-semibold transition-all cursor-pointer ${
                  criticalFilter === "ALL"
                    ? "bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300 shadow-xs"
                    : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                }`}
              >
                All Critical ({criticalItems.length})
              </button>
              <button
                onClick={() => setCriticalFilter("FUEL")}
                className={`px-3 py-1 rounded text-xs font-semibold transition-all cursor-pointer ${
                  criticalFilter === "FUEL"
                    ? "bg-white dark:bg-slate-900 text-amber-700 dark:text-amber-300 shadow-xs"
                    : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                }`}
              >
                Gas Oil / Diesel ({fuelItems.length})
              </button>
              <button
                onClick={() => setCriticalFilter("TIRES")}
                className={`px-3 py-1 rounded text-xs font-semibold transition-all cursor-pointer ${
                  criticalFilter === "TIRES"
                    ? "bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 shadow-xs"
                    : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                }`}
              >
                Fleet Radial Tires ({tireItems.length})
              </button>
              <button
                onClick={() => setCriticalFilter("CAPS")}
                className={`px-3 py-1 rounded text-xs font-semibold transition-all cursor-pointer ${
                  criticalFilter === "CAPS"
                    ? "bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-xs"
                    : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                }`}
              >
                Radiator Pressure Caps ({capItems.length})
              </button>
            </div>

            <div className="text-xs text-gray-500 dark:text-gray-400">
              Showing multi-depot physical balances across Kality Central, Akaki Workshop & Awash Site.
            </div>
          </div>

          {/* Critical Items Multi-Depot Balance Matrix */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                  Multi-Depot Physical Stock Balance Matrix
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Per-store quantity on hand, reorder thresholds, and direct Model 23 reconciliation triggers
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-800 text-xs">
                <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 dark:text-gray-300 font-semibold uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="py-3 px-3.5 text-left">Consumable SKU & Spec</th>
                    <th className="py-3 px-3.5 text-left">Depot Store & Location</th>
                    <th className="py-3 px-3.5 text-center">Book Quantity (On Hand)</th>
                    <th className="py-3 px-3.5 text-center">Safety Reorder Buffer</th>
                    <th className="py-3 px-3.5 text-right">Standard Cost</th>
                    <th className="py-3 px-3.5 text-right">Depot Stock Value</th>
                    <th className="py-3 px-3.5 text-center">Health Status</th>
                    <th className="py-3 px-3.5 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80">
                  {filteredCriticalMaterials.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-gray-400">
                        No matching critical consumables found in selected category.
                      </td>
                    </tr>
                  ) : (
                    filteredCriticalMaterials.flatMap((mat) => {
                      return stores.map((store) => {
                        const inv = mat.inventory.find((i) => i.store.id === store.id);
                        const qty = inv ? inv.quantityOnHand : 0;
                        const reorder = inv ? inv.reorderLevel : 10;
                        const lineVal = qty * mat.unitCost;
                        const isZero = qty === 0;
                        const isLow = qty > 0 && qty <= reorder;

                        return (
                          <tr
                            key={`${mat.id}-${store.id}`}
                            className="hover:bg-gray-50/50 dark:hover:bg-slate-800/50 transition-colors"
                          >
                            <td className="py-3 px-3.5">
                              <div className="font-semibold text-gray-900 dark:text-white flex items-center gap-1.5">
                                {mat.code === "MAT-FUEL-DIESEL" ? (
                                  <Fuel className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                                ) : mat.code.startsWith("EQ-TIR-") ? (
                                  <Truck className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                                ) : (
                                  <Package className="w-3.5 h-3.5 text-teal-500 shrink-0" />
                                )}
                                <span>{mat.name}</span>
                              </div>
                              <div className="text-[10px] text-gray-500 font-mono mt-0.5 flex items-center gap-2">
                                <span className="text-teal-600 dark:text-teal-400 font-bold">
                                  {mat.code}
                                </span>
                                <span>•</span>
                                <span>{mat.uom}</span>
                                <span>•</span>
                                <span>{mat.category}</span>
                              </div>
                            </td>
                            <td className="py-3 px-3.5">
                              <div className="font-medium text-gray-900 dark:text-white">
                                {store.name}
                              </div>
                              <div className="text-[10px] text-gray-400 flex items-center gap-1 mt-0.5">
                                <MapPin className="w-2.5 h-2.5" />
                                <span>{store.location || "Central Yard"}</span>
                              </div>
                            </td>
                            <td className="py-3 px-3.5 text-center font-mono">
                              <span className={`font-bold text-xs ${
                                isZero
                                  ? "text-red-600 dark:text-red-400"
                                  : isLow
                                  ? "text-amber-600 dark:text-amber-400"
                                  : "text-emerald-600 dark:text-emerald-400"
                              }`}>
                                {qty.toLocaleString()} {mat.uom}
                              </span>
                            </td>
                            <td className="py-3 px-3.5 text-center font-mono text-gray-500">
                              {reorder.toLocaleString()} {mat.uom}
                            </td>
                            <td className="py-3 px-3.5 text-right font-mono text-gray-800 dark:text-gray-200">
                              {mat.unitCost.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                            </td>
                            <td className="py-3 px-3.5 text-right font-mono font-bold text-gray-900 dark:text-white">
                              {lineVal.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                            </td>
                            <td className="py-3 px-3.5 text-center">
                              {isZero ? (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300">
                                  Depleted / Zero Stock
                                </span>
                              ) : isLow ? (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                                  Low Stock Alert
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                                  Adequate Reserve
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-3.5 text-center">
                              <button
                                onClick={() => {
                                  setReconcileTarget({ materialId: mat.id, storeId: store.id });
                                  setIsReconcileModalOpen(true);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 text-[10px] font-bold hover:bg-teal-100 transition-colors inline-flex items-center gap-1 cursor-pointer"
                                title="Reconcile physical stock count for this depot (Issue Model 23 SAV)"
                              >
                                <Scale className="w-3 h-3" />
                                <span>Reconcile (SAV)</span>
                              </button>
                            </td>
                          </tr>
                        );
                      });
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Historical SAV Store Adjustment Vouchers Audit Ledger */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                  <ClipboardCheck className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  <span>Store Adjustment Vouchers (Model 23 / SAV) Reconciliation Ledger</span>
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Audit trail of all physical stock reconciliations, evaporation allowances, and write-off vouchers
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href="/materials/inventory/reports/of-023"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold transition-colors shadow-xs"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>OF-023 Dossier &amp; Excel</span>
                </Link>
                <span className="text-xs font-mono font-bold text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 px-2.5 py-1 rounded-lg border border-teal-200 dark:border-teal-800">
                  {savTransactions.length} Adjustment Vouchers Logged
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-800 text-xs">
                <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 dark:text-gray-300 font-semibold uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="py-3 px-3.5 text-left">Voucher No</th>
                    <th className="py-3 px-3.5 text-left">Date</th>
                    <th className="py-3 px-3.5 text-left">Material Consumable</th>
                    <th className="py-3 px-3.5 text-left">Store Depot</th>
                    <th className="py-3 px-3.5 text-center">Variance Adjusted</th>
                    <th className="py-3 px-3.5 text-left">Reason & Audit Findings</th>
                    <th className="py-3 px-3.5 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80">
                  {savTransactions.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-gray-400">
                        No Store Adjustment Vouchers (SAV) recorded yet.
                      </td>
                    </tr>
                  ) : (
                    savTransactions.map((tx) => (
                      <tr
                        key={tx.id}
                        className="hover:bg-gray-50/50 dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <td className="py-3 px-3.5 font-mono font-bold text-teal-600 dark:text-teal-400">
                          {tx.voucherNo}
                        </td>
                        <td className="py-3 px-3.5 text-gray-600 dark:text-gray-300 whitespace-nowrap">
                          {formatDeterministicDate(new Date(tx.date))}
                        </td>
                        <td className="py-3 px-3.5">
                          <div className="font-semibold text-gray-900 dark:text-white">
                            {tx.material.name}
                          </div>
                          <div className="text-[10px] text-gray-400 font-mono">
                            {tx.material.code}
                          </div>
                        </td>
                        <td className="py-3 px-3.5 text-gray-800 dark:text-gray-200">
                          {tx.store?.name || "Depot Yard"}
                        </td>
                        <td className="py-3 px-3.5 text-center font-mono font-bold text-xs text-teal-700 dark:text-teal-300">
                          Δ {tx.quantity.toLocaleString()} {tx.material.uom}
                        </td>
                        <td className="py-3 px-3.5 text-gray-600 dark:text-gray-400 max-w-md">
                          <p className="line-clamp-2">{tx.remarks || "Physical inventory count adjustment"}</p>
                        </td>
                        <td className="py-3 px-3.5 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() => openVoucherFromTx(tx)}
                              className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-bold hover:bg-slate-200 transition-colors inline-flex items-center gap-1 cursor-pointer"
                              title="Quick Voucher Preview Modal"
                            >
                              <Eye className="w-3 h-3" />
                              <span>Preview</span>
                            </button>
                            <Link
                              href={`/materials/inventory/reports/of-023?id=${tx.id}`}
                              className="px-2 py-1 rounded bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 text-[10px] font-bold hover:bg-teal-100 transition-colors inline-flex items-center gap-1 cursor-pointer"
                              title="Official Model 23 Print Certificate & Dossier"
                            >
                              <FileText className="w-3 h-3" />
                              <span>Model 23</span>
                            </Link>
                          </div>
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

      {/* TAB 6: SITE MATERIAL REQUISITIONS (MR/SR & OF-008) */}
      {activeTab === "requests" && (
        <MaterialRequestsClientView
          embedded
          initialRequests={materialRequests}
          initialTransactions={requestTransactions}
          stores={stores}
          materials={materials.map((m) => ({
            id: m.id,
            code: m.code,
            name: m.name,
            uom: m.uom,
          }))}
          projects={projects}
        />
      )}

      {/* TAB 7: DAILY DELIVERIES REGISTER (OF/AGA/SUP/033) */}
      {activeTab === "deliveries" && (
        <DeliveriesClientView
          initialItems={deliveryItems}
          totalItems={deliveryTotalCount}
          stats={deliveryStats}
          availableCategories={deliveryCategories}
          availableProjects={deliveryProjects}
        />
      )}

      {/* TAB 8: SKU MASTER CATALOG & ETHIOPIAN STANDARDS */}
      {activeTab === "catalog" && (
        <MaterialsCatalogClient
          embedded
          materials={materials}
          stores={stores}
          materialCategories={categoryList}
        />
      )}

      {/* TAB 9: CONDEMNATION & DISPOSAL BOARD (MD-01 / OF-035) */}
      {activeTab === "disposal" && (
        <DisposalClientView
          records={disposalRecords}
          stores={stores}
          projects={projects}
        />
      )}

      {/* Official Ethiopian Store Voucher Print & Preview Modal */}
      <StoreVoucherModal
        voucher={selectedVoucher}
        isOpen={!!selectedVoucher}
        onClose={() => setSelectedVoucher(null)}
      />

      {/* Controlled ReconcileStockModal for table-level action triggers */}
      <ReconcileStockModal
        stores={stores}
        materials={materials}
        preselectedMaterialId={reconcileTarget?.materialId}
        preselectedStoreId={reconcileTarget?.storeId}
        isOpen={isReconcileModalOpen}
        onClose={() => {
          setIsReconcileModalOpen(false);
          setReconcileTarget(null);
        }}
      />
    </div>
  );
}

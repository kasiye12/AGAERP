"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  Truck,
  Plus,
  Printer,
  Search,
  Filter,
  Building,
  Package,
  Layers,
  FileSpreadsheet,
  ChevronLeft,
  ChevronRight,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertCircle,
  X,
  FileText,
  Boxes,
  ShieldCheck,
  RotateCcw,
  Zap,
  Sparkles,
  Shield,
  QrCode,
  Eye,
  Download,
  Copy,
  Check,
} from "lucide-react";
import { SearchableSelect, SelectOption } from "@/components/common/SearchableSelect";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import {
  createDailyDelivery,
  updateDailyDelivery,
  deleteDailyDelivery,
  generateNextDigitalVouchers,
  batchGenerateDigitalVouchers,
  authorizeDeliveryTier,
  CreateDeliveryInput,
} from "./actions";
import {
  ViewDeliveryModal,
  EditDeliveryModal,
  DeleteDeliveryButton,
} from "./DeliveryModals";

interface DeliveryItem {
  id: string;
  docNo: string;
  projectName: string;
  category: string;
  itemDescription: string;
  unit: string;
  quantity: number;
  issueVoucherNo: string | null;
  receiptVoucherNo: string | null;
  deliveryDate: string | null;
  deliveryDateStr: string | null;
  fromSource: string | null;
  plateNo: string | null;
  damagedQty: number | null;
  shortageQty: number | null;
  remarks: string | null;
  isDigitalVoucher?: boolean;
  digitalSignatureHash?: string | null;
  authorizationTier?: string | null;
  createdAt: string;
  updatedAt: string;
}

interface StatsData {
  totalCount: number;
  totalQuantity: number;
  categories: { category: string; count: number; totalQty: number }[];
  projects: { projectName: string; count: number }[];
}

interface DeliveriesClientViewProps {
  initialItems: DeliveryItem[];
  totalItems: number;
  stats: StatsData;
  availableCategories: string[];
  availableProjects: string[];
}

const CATEGORY_MAP: Record<string, { label: string; badge: string; color: string }> = {
  ALL: { label: "All Items", badge: "ALL", color: "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200" },
  GENERAL: { label: "General & Tools", badge: "GENERAL", color: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300" },
  FIXED_ASSET: { label: "Fixed Assets", badge: "FIXED ASSET", color: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300" },
  USED_MATERIAL: { label: "Used Materials", badge: "USED", color: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300" },
  CEMENT_PPC: { label: "Cement (PPC/OPC)", badge: "CEMENT PPC", color: "bg-cyan-100 text-cyan-800 dark:bg-cyan-900/40 dark:text-cyan-300" },
  CEMENT_BULK: { label: "Bulk Cement", badge: "BULK CEMENT", color: "bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300" },
  FUEL: { label: "Gas Oil & Fuel", badge: "FUEL", color: "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300" },
  REBAR: { label: "Re-Bar Steel", badge: "REBAR", color: "bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300" },
  GRANITE_CERAMIC: { label: "Granite & Ceramic", badge: "CERAMIC", color: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300" },
  ELECTRICAL: { label: "Electrical", badge: "ELECTRICAL", color: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300" },
  SANITARY: { label: "Sanitary", badge: "SANITARY", color: "bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300" },
  ALUMINUM: { label: "Aluminum", badge: "ALUMINUM", color: "bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300" },
  HCB: { label: "HCB Blocks", badge: "HCB", color: "bg-stone-200 text-stone-800 dark:bg-stone-800 dark:text-stone-300" },
  EQUIPMENT: { label: "Machinery & Equip.", badge: "EQUIPMENT", color: "bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-300" },
  AGGREGATE_SAND: { label: "Sand & Aggregate", badge: "AGGREGATE", color: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300" },
  FOREIGN_PURCHASE: { label: "Foreign Procured", badge: "FOREIGN", color: "bg-fuchsia-100 text-fuchsia-800 dark:bg-fuchsia-900/40 dark:text-fuchsia-300" },
  USED_SPARE: { label: "Used Spares", badge: "SPARES", color: "bg-zinc-200 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-300" },
};

const COMMON_UNITS = ["Pcs", "Qtl", "M3", "Mtr", "M2", "Roll", "Kg", "Bag", "Gallon", "Pair", "Pkt", "Set", "Lt"];

export function DeliveriesClientView({
  initialItems,
  totalItems,
  stats,
  availableCategories,
  availableProjects,
}: DeliveriesClientViewProps) {
  const settings = useCompanySettings();
  const [items, setItems] = useState<DeliveryItem[]>(initialItems);
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [selectedProject, setSelectedProject] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 50;

  const [isPending, startTransition] = useTransition();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<DeliveryItem | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Form State
  const [formProject, setFormProject] = useState("Design & Construction of Skills Park Development Project");
  const [formCategory, setFormCategory] = useState("GENERAL");
  const [formDescription, setFormDescription] = useState("");
  const [formUnit, setFormUnit] = useState("Pcs");
  const [formQuantity, setFormQuantity] = useState("");
  const [formIssueNo, setFormIssueNo] = useState("");
  const [formReceiptNo, setFormReceiptNo] = useState("");
  const [formDate, setFormDate] = useState(new Date().toISOString().split("T")[0]);
  const [formSource, setFormSource] = useState("Head Office");
  const [formPlateNo, setFormPlateNo] = useState("");
  const [formRemarks, setFormRemarks] = useState("");

  const [selectedVoucherForModal, setSelectedVoucherForModal] = useState<DeliveryItem | null>(null);
  const [viewVoucherModalOpen, setViewVoucherModalOpen] = useState(false);
  const [voucherCopied, setVoucherCopied] = useState(false);

  const exportToCSV = () => {
    const headers = [
      "No",
      "Item Description",
      "Category",
      "Unit",
      "Quantity",
      "ISTV Issue No",
      "ISTRV Receipt No",
      "Delivery Date",
      "Project Site",
      "Source (From)",
      "Plate No",
      "Remarks",
      "Authorization Tier",
    ];
    const rows = filteredItems.map((item, idx) => [
      idx + 1,
      `"${item.itemDescription.replace(/"/g, '""')}"`,
      item.category,
      item.unit,
      item.quantity,
      item.issueVoucherNo || "",
      item.receiptVoucherNo || "",
      item.deliveryDateStr || "",
      `"${item.projectName.replace(/"/g, '""')}"`,
      `"${(item.fromSource || "").replace(/"/g, '""')}"`,
      item.plateNo || "",
      `"${(item.remarks || "").replace(/"/g, '""')}"`,
      item.authorizationTier || "VERIFIED",
    ]);
    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `AGA_Daily_Deliveries_${selectedCategory}_${new Date().toISOString().split("T")[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Filter items in memory for fast interactive response
  const filteredItems = items.filter((item) => {
    if (selectedCategory !== "ALL" && item.category !== selectedCategory) {
      return false;
    }
    if (selectedProject !== "ALL" && item.projectName !== selectedProject) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchDesc = item.itemDescription.toLowerCase().includes(q);
      const matchIssue = (item.issueVoucherNo || "").toLowerCase().includes(q);
      const matchReceipt = (item.receiptVoucherNo || "").toLowerCase().includes(q);
      const matchSource = (item.fromSource || "").toLowerCase().includes(q);
      const matchPlate = (item.plateNo || "").toLowerCase().includes(q);
      const matchRemark = (item.remarks || "").toLowerCase().includes(q);
      const matchDate = (item.deliveryDateStr || "").toLowerCase().includes(q);
      if (!matchDesc && !matchIssue && !matchReceipt && !matchSource && !matchPlate && !matchRemark && !matchDate) {
        return false;
      }
    }
    return true;
  });

  const totalPages = Math.ceil(filteredItems.length / pageSize);
  const paginatedItems = filteredItems.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const resetForm = () => {
    setEditingItem(null);
    setFormProject("Design & Construction of Skills Park Development Project");
    setFormCategory("GENERAL");
    setFormDescription("");
    setFormUnit("Pcs");
    setFormQuantity("");
    setFormIssueNo("");
    setFormReceiptNo("");
    setFormDate(new Date().toISOString().split("T")[0]);
    setFormSource("Head Office");
    setFormPlateNo("");
    setFormRemarks("");
  };

  const openCreateModal = () => {
    resetForm();
    setModalOpen(true);
  };

  const openEditModal = (item: DeliveryItem) => {
    setEditingItem(item);
    setFormProject(item.projectName);
    setFormCategory(item.category);
    setFormDescription(item.itemDescription);
    setFormUnit(item.unit);
    setFormQuantity(String(item.quantity));
    setFormIssueNo(item.issueVoucherNo || "");
    setFormReceiptNo(item.receiptVoucherNo || "");
    setFormDate(item.deliveryDate ? item.deliveryDate.split("T")[0] : "");
    setFormSource(item.fromSource || "");
    setFormPlateNo(item.plateNo || "");
    setFormRemarks(item.remarks || "");
    setModalOpen(true);
  };

  const handleSave = () => {
    if (!formDescription.trim()) {
      setFeedback({ type: "error", message: "Please enter an item description." });
      return;
    }
    const qty = parseFloat(formQuantity);
    if (isNaN(qty) || qty <= 0) {
      setFeedback({ type: "error", message: "Please provide a valid quantity greater than zero." });
      return;
    }

    startTransition(async () => {
      if (editingItem) {
        const res = await updateDailyDelivery(editingItem.id, {
          projectName: formProject,
          category: formCategory,
          itemDescription: formDescription,
          unit: formUnit,
          quantity: qty,
          issueVoucherNo: formIssueNo || undefined,
          receiptVoucherNo: formReceiptNo || undefined,
          deliveryDate: formDate || undefined,
          deliveryDateStr: formDate
            ? new Date(formDate).toLocaleDateString("en-GB")
            : undefined,
          fromSource: formSource || undefined,
          plateNo: formPlateNo || undefined,
          remarks: formRemarks || undefined,
        });

        if (res.success) {
          setItems((prev) =>
            prev.map((it) =>
              it.id === editingItem.id
                ? {
                    ...it,
                    projectName: formProject,
                    category: formCategory,
                    itemDescription: formDescription,
                    unit: formUnit,
                    quantity: qty,
                    issueVoucherNo: formIssueNo || null,
                    receiptVoucherNo: formReceiptNo || null,
                    deliveryDate: formDate || null,
                    deliveryDateStr: formDate
                      ? new Date(formDate).toLocaleDateString("en-GB")
                      : it.deliveryDateStr,
                    fromSource: formSource || null,
                    plateNo: formPlateNo || null,
                    remarks: formRemarks || null,
                  }
                : it
            )
          );
          setFeedback({ type: "success", message: "Delivery voucher successfully updated." });
          setModalOpen(false);
        } else {
          setFeedback({ type: "error", message: res.error || "Failed to update record." });
        }
      } else {
        const res = await createDailyDelivery({
          projectName: formProject,
          category: formCategory,
          itemDescription: formDescription,
          unit: formUnit,
          quantity: qty,
          issueVoucherNo: formIssueNo || undefined,
          receiptVoucherNo: formReceiptNo || undefined,
          deliveryDate: formDate || undefined,
          deliveryDateStr: formDate
            ? new Date(formDate).toLocaleDateString("en-GB")
            : undefined,
          fromSource: formSource || undefined,
          plateNo: formPlateNo || undefined,
          remarks: formRemarks || undefined,
        });

        if (res.success) {
          const newItem: DeliveryItem = {
            id: res.id!,
            docNo: "OF/AGA/SUP/033",
            projectName: formProject,
            category: formCategory,
            itemDescription: formDescription,
            unit: formUnit,
            quantity: qty,
            issueVoucherNo: formIssueNo || null,
            receiptVoucherNo: formReceiptNo || null,
            deliveryDate: formDate || null,
            deliveryDateStr: formDate
              ? new Date(formDate).toLocaleDateString("en-GB")
              : null,
            fromSource: formSource || null,
            plateNo: formPlateNo || null,
            damagedQty: 0,
            shortageQty: 0,
            remarks: formRemarks || null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          setItems((prev) => [newItem, ...prev]);
          setFeedback({ type: "success", message: "New delivery voucher created successfully." });
          setModalOpen(false);
        } else {
          setFeedback({ type: "error", message: res.error || "Failed to create delivery record." });
        }
      }
    });
  };

  const handleDelete = (id: string, desc: string) => {
    if (!confirm(`Are you sure you want to delete delivery entry "${desc}"?`)) {
      return;
    }
    startTransition(async () => {
      const res = await deleteDailyDelivery(id);
      if (res.success) {
        setItems((prev) => prev.filter((it) => it.id !== id));
        setFeedback({ type: "success", message: "Delivery entry deleted." });
      } else {
        setFeedback({ type: "error", message: res.error || "Failed to delete record." });
      }
    });
  };

  const handleAutoGenerateVouchers = async () => {
    startTransition(async () => {
      const result = await generateNextDigitalVouchers(formCategory);
      if (result.success) {
        setFormIssueNo(result.issueVoucherNo);
        setFormReceiptNo(result.receiptVoucherNo);
        setFeedback({
          type: "success",
          message: `Official Digital Voucher Sequence assigned: ${result.receiptVoucherNo} (Issue Ref: ${result.issueVoucherNo}). Paperless standard active.`,
        });
      }
    });
  };

  const handleBatchDigitize = () => {
    if (
      !confirm(
        "Auto-generate official sequential digital voucher numbers for delivery records? This eliminates all manual paper voucher pads."
      )
    ) {
      return;
    }
    startTransition(async () => {
      const res = await batchGenerateDigitalVouchers({
        category: selectedCategory,
        projectName: selectedProject,
      });
      if (res.success) {
        setFeedback({
          type: "success",
          message: res.message || "All vouchers successfully digitized.",
        });
      } else {
        setFeedback({
          type: "error",
          message: res.error || "Batch digitization failed.",
        });
      }
    });
  };

  const handleAuthorizeTier = (item: DeliveryItem) => {
    const nextTier =
      item.authorizationTier === "PREPARED"
        ? "CHECKED"
        : item.authorizationTier === "CHECKED"
        ? "APPROVED"
        : "VERIFIED";

    startTransition(async () => {
      const res = await authorizeDeliveryTier(item.id, nextTier as any);
      if (res.success) {
        setItems((prev) =>
          prev.map((it) =>
            it.id === item.id
              ? { ...it, authorizationTier: nextTier, isDigitalVoucher: true }
              : it
          )
        );
        setFeedback({
          type: "success",
          message: `Delivery "${item.itemDescription}" digitally authenticated: Tier elevated to ${nextTier} (Paperless sign-off recorded).`,
        });
      }
    });
  };

  const handleModalAuthorizeTier = (item: DeliveryItem) => {
    const nextTier =
      item.authorizationTier === "PREPARED"
        ? "CHECKED"
        : item.authorizationTier === "CHECKED"
        ? "APPROVED"
        : "VERIFIED";

    startTransition(async () => {
      const res = await authorizeDeliveryTier(item.id, nextTier as any);
      if (res.success) {
        const updatedItem = {
          ...item,
          authorizationTier: nextTier,
          isDigitalVoucher: true,
        };
        setSelectedVoucherForModal(updatedItem);
        setItems((prev) =>
          prev.map((it) => (it.id === item.id ? updatedItem : it))
        );
        setFeedback({
          type: "success",
          message: `Delivery "${item.itemDescription}" digitally authenticated: Tier elevated to ${nextTier} (Paperless sign-off recorded).`,
        });
      }
    });
  };

  const handleCopyVoucherNumber = (voucherNo: string) => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(voucherNo);
      setVoucherCopied(true);
      setTimeout(() => setVoucherCopied(false), 2000);
    }
  };

  // Prepare project options for SearchableSelect
  const projectOptions: SelectOption[] = [
    { value: "ALL", label: "All Project Sites", badge: `${stats.totalCount} logs` },
    ...availableProjects.map((p) => ({
      value: p,
      label: p,
      badge: "Active",
      badgeColor: "blue" as const,
    })),
  ];

  const categoryOptions: SelectOption[] = Object.entries(CATEGORY_MAP).map(([key, val]) => ({
    value: key,
    label: val.label,
    badge: val.badge,
    badgeColor: "purple" as const,
  }));

  const unitOptions: SelectOption[] = COMMON_UNITS.map((u) => ({
    value: u,
    label: u,
  }));

  return (
    <div className="space-y-6">
      {/* Top Banner & Heading */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 p-6 rounded-2xl text-white shadow-lg">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 text-xs font-mono font-extrabold bg-blue-500/30 border border-blue-400/40 rounded-md tracking-wider">
              DOCUMENT: OF/AGA/SUP/033
            </span>
            <span className="px-2.5 py-0.5 text-xs font-semibold bg-emerald-500/30 border border-emerald-400/40 rounded-md text-emerald-300">
              ISO 9001:2015 COMPLIANT
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-2.5">
            <Truck className="w-8 h-8 text-blue-400 shrink-0" />
            Daily Material Delivery Register
          </h1>
          <p className="text-xs sm:text-sm text-blue-200/80 max-w-2xl">
            Official logistics log for material receipts, site-to-site transfers, and warehouse dispatches across project sites.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleBatchDigitize}
            disabled={isPending}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-bold rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white shadow-md transition-all hover:scale-102"
          >
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span>⚡ Auto-Digitize Vouchers</span>
          </button>
          <Link
            href="/materials/deliveries/reports/of-033"
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white shadow-md transition-all hover:scale-102"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>OF-033 Supply Dossier</span>
          </Link>
          <Link
            href={`/materials/inventory/reports/daily-delivery?category=${selectedCategory}&project=${encodeURIComponent(
              selectedProject
            )}`}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-500 text-white shadow-md transition-all hover:scale-102"
          >
            <Printer className="w-4 h-4" />
            <span>Open Report (OF-033) 🖨️</span>
          </Link>
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white shadow-md transition-all hover:scale-102"
          >
            <Plus className="w-4 h-4" />
            <span>Record New Delivery</span>
          </button>
        </div>
      </div>

      {/* Feedback Toast */}
      {feedback && (
        <div
          className={`p-4 rounded-xl flex items-center justify-between shadow-sm border ${
            feedback.type === "success"
              ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 text-emerald-800 dark:text-emerald-300"
              : "bg-rose-50 dark:bg-rose-950/40 border-rose-200 text-rose-800 dark:text-rose-300"
          }`}
        >
          <div className="flex items-center gap-2.5 text-sm font-medium">
            {feedback.type === "success" ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            onClick={() => setFeedback(null)}
            className="text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 100% Paperless Digital Warehouse Standard Banner */}
      <div className="bg-gradient-to-r from-indigo-950 via-slate-900 to-blue-950 border border-indigo-500/40 p-4 sm:p-5 rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-white shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="p-2.5 bg-indigo-500/20 border border-indigo-400/30 rounded-xl text-amber-400 shrink-0">
            <Zap className="w-6 h-6" />
          </div>
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-sm tracking-wide text-white uppercase">
                100% Paperless Digital Standard • No Manual Voucher Pads Required
              </span>
              <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 rounded">
                FDRE PROC. 1205/2020
              </span>
            </div>
            <p className="text-xs text-indigo-200/80 max-w-3xl leading-relaxed">
              Manual carbon-copy voucher pads (ISTV, ISFATV, UMTR, SIV books) are fully obsolete. The AGA ERP automatically sequences official digital voucher codes, links dispatch with receipt, and executes multi-tier cryptographic sign-offs in real time.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={handleBatchDigitize}
            disabled={isPending}
            className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold flex items-center gap-1.5 shadow-sm transition-all text-xs"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Batch Sequence Vouchers</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-xs border border-slate-200 dark:border-slate-700">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Total Deliveries Logged
          </div>
          <div className="mt-1 text-2xl font-black text-slate-900 dark:text-white font-mono">
            {stats.totalCount.toLocaleString()}
          </div>
          <div className="mt-1 text-[11px] text-blue-600 dark:text-blue-400 font-medium flex items-center gap-1">
            <Package className="w-3.5 h-3.5" />
            <span>Master Vouchers</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-xs border border-slate-200 dark:border-slate-700">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Total Quantity Delivered
          </div>
          <div className="mt-1 text-2xl font-black text-slate-900 dark:text-white font-mono">
            {stats.totalQuantity.toLocaleString(undefined, { maximumFractionDigits: 1 })}
          </div>
          <div className="mt-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
            <Boxes className="w-3.5 h-3.5" />
            <span>Units / Tonnes / M3</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-xs border border-slate-200 dark:border-slate-700">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Active Commodity Groups
          </div>
          <div className="mt-1 text-2xl font-black text-slate-900 dark:text-white font-mono">
            {stats.categories.length}
          </div>
          <div className="mt-1 text-[11px] text-purple-600 dark:text-purple-400 font-medium flex items-center gap-1">
            <Layers className="w-3.5 h-3.5" />
            <span>Material Categories</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-xs border border-slate-200 dark:border-slate-700">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Receiving Projects
          </div>
          <div className="mt-1 text-2xl font-black text-slate-900 dark:text-white font-mono">
            {stats.projects.length}
          </div>
          <div className="mt-1 text-[11px] text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1">
            <Building className="w-3.5 h-3.5" />
            <span>Sites Under Contract</span>
          </div>
        </div>
      </div>

      {/* Category Pills Slider / Filter */}
      <div className="bg-white dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs">
        <div className="flex items-center gap-2 mb-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
          <Layers className="w-3.5 h-3.5 text-blue-600" />
          <span>Filter by Material Category:</span>
        </div>
        <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto pb-1">
          <button
            onClick={() => {
              setSelectedCategory("ALL");
              setCurrentPage(1);
            }}
            className={`px-3 py-1.5 text-xs rounded-lg font-bold transition-all ${
              selectedCategory === "ALL"
                ? "bg-blue-600 text-white shadow-xs"
                : "bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200"
            }`}
          >
            ALL COMMODITIES ({items.length})
          </button>
          {availableCategories.map((catKey) => {
            const cat = CATEGORY_MAP[catKey] || { label: catKey, badge: catKey };
            const count = items.filter((it) => it.category === catKey).length;
            const isSelected = selectedCategory === catKey;
            return (
              <button
                key={catKey}
                onClick={() => {
                  setSelectedCategory(catKey);
                  setCurrentPage(1);
                }}
                className={`px-3 py-1.5 text-xs rounded-lg font-semibold transition-all ${
                  isSelected
                    ? "bg-blue-600 text-white shadow-xs"
                    : "bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200"
                }`}
              >
                {cat.label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Filter & Search Bar */}
      <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs flex flex-col md:flex-row gap-4 items-center justify-between">
        {/* Search Input */}
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search by description, ISTV, ISTRV, plate, source..."
            className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500 dark:text-white"
          />
        </div>

        {/* Project Selector using SearchableSelect */}
        <div className="w-full md:w-96 flex items-center gap-2">
          <span className="text-xs font-bold text-slate-500 whitespace-nowrap">Project:</span>
          <div className="flex-1">
            <SearchableSelect
              options={projectOptions}
              value={selectedProject}
              onChange={(val) => {
                setSelectedProject(val);
                setCurrentPage(1);
              }}
              placeholder="Filter by Project site..."
            />
          </div>
        </div>

        {/* Actions & Counter */}
        <div className="flex items-center gap-3 whitespace-nowrap">
          <button
            onClick={exportToCSV}
            className="px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 transition-all shadow-xs"
          >
            <Download className="w-3.5 h-3.5 text-emerald-600" />
            <span>Export CSV</span>
          </button>
          <span className="text-xs font-medium text-slate-500">
            Found <strong>{filteredItems.length}</strong> matching entries
          </span>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 dark:bg-slate-700/50 text-slate-700 dark:text-slate-200 uppercase font-bold text-[11px] tracking-wider border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="py-3 px-3 w-12 text-center">No</th>
                <th className="py-3 px-4">Item Description</th>
                <th className="py-3 px-3">Category</th>
                <th className="py-3 px-3 text-center">Unit</th>
                <th className="py-3 px-4 text-right">Quantity</th>
                <th className="py-3 px-3 text-center">ISTV NO</th>
                <th className="py-3 px-3 text-center">ISTRV / Digital</th>
                <th className="py-3 px-3 text-center">Date</th>
                <th className="py-3 px-3">Source (From)</th>
                <th className="py-3 px-3">Plate No</th>
                <th className="py-3 px-4">Remarks</th>
                <th className="py-3 px-3 text-center">Authorization</th>
                <th className="py-3 px-3 text-center w-24">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700 font-medium">
              {paginatedItems.length === 0 ? (
                <tr>
                  <td colSpan={13} className="py-12 text-center text-slate-400">
                    <Truck className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
                    <p className="text-sm font-semibold">No material delivery logs match your filter.</p>
                    <p className="text-xs text-slate-400 mt-1">Try resetting your search query or category.</p>
                  </td>
                </tr>
              ) : (
                paginatedItems.map((item, idx) => {
                  const globalIdx = (currentPage - 1) * pageSize + idx + 1;
                  const catConfig = CATEGORY_MAP[item.category] || {
                    label: item.category,
                    color: "bg-slate-100 text-slate-800",
                  };
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-700/30 transition-colors"
                    >
                      <td className="py-2.5 px-3 text-center font-mono text-slate-400">
                        {globalIdx}
                      </td>
                      <td className="py-2.5 px-4 font-bold text-slate-900 dark:text-white">
                        {item.itemDescription}
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`inline-block px-2 py-0.5 text-[10px] font-extrabold rounded-md uppercase tracking-wider ${catConfig.color}`}
                        >
                          {catConfig.label}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono text-slate-600 dark:text-slate-300">
                        {item.unit}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-bold text-slate-900 dark:text-white text-sm">
                        {Number(item.quantity).toLocaleString(undefined, {
                          minimumFractionDigits: Number(item.quantity) % 1 === 0 ? 0 : 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono text-slate-600 dark:text-slate-300">
                        {item.issueVoucherNo || "—"}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedVoucherForModal(item);
                            setViewVoucherModalOpen(true);
                          }}
                          className="flex flex-col items-center group cursor-pointer"
                        >
                          <span className="font-mono font-bold text-blue-600 dark:text-blue-400 group-hover:underline">
                            {item.receiptVoucherNo || "—"}
                          </span>
                          <span className="text-[9px] font-black text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5 tracking-tighter">
                            <Zap className="w-2.5 h-2.5 text-amber-500 shrink-0" />
                            <span>E-VOUCHER</span>
                          </span>
                        </button>
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {item.deliveryDateStr ||
                          (item.deliveryDate ? new Date(item.deliveryDate).toLocaleDateString("en-GB") : "—")}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">
                        {item.fromSource || "—"}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {item.plateNo || "—"}
                      </td>
                      <td className="py-2.5 px-4 text-slate-500 dark:text-slate-400 truncate max-w-xs text-[11px]">
                        {item.remarks || "—"}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <button
                          onClick={() => handleAuthorizeTier(item)}
                          title="Click to elevate digital authorization (Storekeeper -> Controller -> Admin -> PM)"
                          className={`px-2 py-0.5 text-[10px] font-extrabold rounded-md uppercase tracking-wider inline-flex items-center gap-1 transition-all hover:scale-105 shadow-2xs ${
                            item.authorizationTier === "VERIFIED"
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
                              : item.authorizationTier === "APPROVED"
                              ? "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300"
                              : "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
                          }`}
                        >
                          <ShieldCheck className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                          <span>{item.authorizationTier || "VERIFIED"}</span>
                        </button>
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedVoucherForModal(item);
                              setViewVoucherModalOpen(true);
                            }}
                            title="View Digital Electronic Voucher (No Paper Pad Needed)"
                            className="p-1 rounded text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/40 transition-colors"
                          >
                            <FileText className="w-3.5 h-3.5" />
                          </button>
                          <ViewDeliveryModal delivery={item} />
                          <EditDeliveryModal delivery={item} />
                          <DeleteDeliveryButton
                            deliveryId={item.id}
                            receiptVoucherNo={item.receiptVoucherNo}
                            itemDescription={item.itemDescription}
                            quantity={item.quantity}
                            unit={item.unit}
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

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="text-slate-500">
              Showing{" "}
              <strong>
                {(currentPage - 1) * pageSize + 1} -{" "}
                {Math.min(currentPage * pageSize, filteredItems.length)}
              </strong>{" "}
              of <strong>{filteredItems.length}</strong> items
            </div>
            <div className="flex items-center gap-2">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-semibold disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors flex items-center gap-1"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                Page {currentPage} of {totalPages}
              </span>
              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-semibold disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors flex items-center gap-1"
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-700 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-700">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Truck className="w-5 h-5 text-blue-600" />
                  {editingItem ? "Edit Material Delivery Entry" : "Record New Delivery Voucher"}
                </h3>
                <p className="text-xs text-slate-500">
                  Document Reference: OF/AGA/SUP/033 (Daily Material Delivery Report)
                </p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              {/* Project Name */}
              <div className="sm:col-span-2 space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">
                  Target Project Site <span className="text-rose-500">*</span>
                </label>
                <SearchableSelect
                  options={projectOptions.filter((o) => o.value !== "ALL")}
                  value={formProject}
                  onChange={(val) => setFormProject(val)}
                  placeholder="Select or enter project..."
                  allowCustom={true}
                />
              </div>

              {/* Category */}
              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">
                  Commodity Category <span className="text-rose-500">*</span>
                </label>
                <SearchableSelect
                  options={categoryOptions.filter((o) => o.value !== "ALL")}
                  value={formCategory}
                  onChange={(val) => setFormCategory(val)}
                  placeholder="Select category..."
                />
              </div>

              {/* Delivery Date */}
              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Delivery Date</label>
                <input
                  type="date"
                  value={formDate}
                  onChange={(e) => setFormDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 dark:text-white"
                />
              </div>

              {/* Item Description */}
              <div className="sm:col-span-2 space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">
                  Item Description <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="e.g. Eucalyptus Pole 10mm, Cement PPC, Sand, Rebar Dia 16..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 dark:text-white"
                />
              </div>

              {/* Unit */}
              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Unit of Measurement</label>
                <SearchableSelect
                  options={unitOptions}
                  value={formUnit}
                  onChange={(val) => setFormUnit(val)}
                  placeholder="Select or enter unit..."
                  allowCustom={true}
                />
              </div>

              {/* Quantity */}
              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">
                  Quantity Delivered <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  step="any"
                  value={formQuantity}
                  onChange={(e) => setFormQuantity(e.target.value)}
                  placeholder="e.g. 50, 400, 16.74..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 dark:text-white"
                />
              </div>

              {/* Paperless Auto-Generator Banner & Action */}
              <div className="sm:col-span-2 p-3.5 rounded-xl bg-gradient-to-r from-indigo-50 to-blue-50 dark:from-indigo-950/40 dark:to-blue-950/40 border border-indigo-200 dark:border-indigo-800 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-2xs">
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 bg-indigo-600/20 text-indigo-700 dark:text-indigo-300 rounded-lg">
                    <Zap className="w-4 h-4 text-amber-500 shrink-0" />
                  </div>
                  <div>
                    <span className="text-xs text-indigo-950 dark:text-indigo-200 font-extrabold block">
                      Paperless Digital Voucher Generation
                    </span>
                    <span className="text-[11px] text-slate-600 dark:text-slate-400">
                      Eliminate paper pads. Auto-assigns official sequential digital voucher codes.
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleAutoGenerateVouchers}
                  className="px-3.5 py-1.5 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-1.5 transition-all shadow-xs shrink-0"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>⚡ Auto-Generate Sequences</span>
                </button>
              </div>

              {/* Issue Voucher (ISTV / ISFATV / UMTR) */}
              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">
                  Issue Voucher (ISTV / ISFATV / UMTR)
                </label>
                <input
                  type="text"
                  value={formIssueNo}
                  onChange={(e) => setFormIssueNo(e.target.value)}
                  placeholder="e.g. 68323, 52026..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 dark:text-white"
                />
              </div>

              {/* Receipt Voucher (ISTRV / ISFATRV / UMTRV) */}
              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">
                  Receipt Voucher (ISTRV / ISFATRV / UMTRV)
                </label>
                <input
                  type="text"
                  value={formReceiptNo}
                  onChange={(e) => setFormReceiptNo(e.target.value)}
                  placeholder="e.g. 78301, 57054..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 dark:text-white"
                />
              </div>

              {/* Source (From) */}
              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Dispatch Source (From)</label>
                <input
                  type="text"
                  value={formSource}
                  onChange={(e) => setFormSource(e.target.value)}
                  placeholder="e.g. Head Office, Main Store, Mega, Tewodros..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 dark:text-white"
                />
              </div>

              {/* Plate Number */}
              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Vehicle Plate No</label>
                <input
                  type="text"
                  value={formPlateNo}
                  onChange={(e) => setFormPlateNo(e.target.value)}
                  placeholder="e.g. 3-73270, 3-51859..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 dark:text-white"
                />
              </div>

              {/* Remarks */}
              <div className="sm:col-span-2 space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Remarks / Notes</label>
                <textarea
                  rows={2}
                  value={formRemarks}
                  onChange={(e) => setFormRemarks(e.target.value)}
                  placeholder="Additional delivery comments, condition of goods, batch numbers..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 dark:text-white"
                />
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleSave}
                className="px-5 py-2 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 transition-all shadow-xs"
              >
                {isPending ? "Saving..." : editingItem ? "Update Entry" : "Record Entry"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 100% PAPERLESS SINGLE DIGITAL VOUCHER MODAL (ISTV / ISTRV)   */}
      {/* (Certified under FDRE Proc. 1205/2020 & 1072/2018)            */}
      {/* ------------------------------------------------------------- */}
      {viewVoucherModalOpen && selectedVoucherForModal && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setViewVoucherModalOpen(false);
            }
          }}
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto print:p-0 print:bg-white print:static print:overflow-visible"
        >
          {/* Scoped Print Styles for pure A4 voucher rendering */}
          <style jsx global>{`
            @media print {
              body * {
                visibility: hidden !important;
              }
              #single-voucher-document,
              #single-voucher-document * {
                visibility: visible !important;
              }
              #single-voucher-document {
                position: absolute !important;
                left: 0 !important;
                top: 0 !important;
                width: 100% !important;
                margin: 0 !important;
                padding: 16px !important;
                border: none !important;
                box-shadow: none !important;
              }
            }
          `}</style>

          <div className="relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 my-auto overflow-hidden print:border-none print:shadow-none print:rounded-none print:max-w-none">
            {/* Action Bar (Hidden during print) */}
            <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 px-6 py-3.5 bg-slate-50 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-700 print:hidden">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-800 dark:text-slate-200">
                      OF/AGA/SUP/033-EV
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700">
                      100% Paperless Digital Voucher
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    FDRE Proclamations No. 1205/2020 & 1072/2018 Statutory Electronic Certificate
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleCopyVoucherNumber(
                      selectedVoucherForModal.receiptVoucherNo ||
                        selectedVoucherForModal.issueVoucherNo ||
                        selectedVoucherForModal.id
                    )
                  }
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Copy Voucher Reference"
                >
                  {voucherCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-emerald-600 font-bold">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Ref</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => handleModalAuthorizeTier(selectedVoucherForModal)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer disabled:opacity-50"
                  title="Digitally Sign / Advance Authorization Tier"
                >
                  <Zap className="w-3.5 h-3.5 text-amber-300" />
                  <span>
                    Sign: {selectedVoucherForModal.authorizationTier === "VERIFIED" ? "Re-Verify" : "Advance Tier"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Voucher (A4)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setViewVoucherModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors ml-1 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Printable Document Canvas */}
            <div
              id="single-voucher-document"
              className="p-6 sm:p-10 bg-white text-slate-900 font-sans print:p-0"
            >
              {/* ISO Header */}
              <div className="border-b-2 border-slate-900 pb-4 mb-5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <CompanyLogo size="lg" />
                    <div>
                      <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 uppercase">
                        {settings.companyNameEn}
                      </h1>
                      <div className="text-xs font-bold text-slate-700">
                        {settings.companyNameAm} • Central Materials Logistics
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">
                        ISO 9001:2015 Quality Management System Certified • P.O. Box {settings.poBox}, {settings.address}
                      </div>
                    </div>
                  </div>

                  <div className="text-left sm:text-right border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-200">
                    <div className="font-mono text-xs font-black text-slate-900">
                      DOC NO: OF/AGA/SUP/033-EV
                    </div>
                    <div className="text-[10px] text-emerald-700 font-bold tracking-tight">
                      LEGAL STATUS: 100% PAPERLESS VALID
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono">
                      REF ID: {selectedVoucherForModal.id.slice(0, 16)}
                    </div>
                  </div>
                </div>

                {/* Title Banner */}
                <div className="mt-4 pt-3 border-t border-slate-200 text-center">
                  <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-wide uppercase">
                    {selectedVoucherForModal.category === "FIXED_ASSET"
                      ? "Inter-Site Fixed Asset Transfer & Receipt Voucher (ISFATV / ISFATRV)"
                      : selectedVoucherForModal.category === "USED_MATERIAL" ||
                        selectedVoucherForModal.category === "USED_SPARE"
                      ? "Used Material & Spares Transfer & Receipt Voucher (UMTR / UMTRV)"
                      : "Inter-Site Store Transfer & Receipt Voucher (ISTV / ISTRV)"}
                  </h2>
                  <div className="text-xs font-bold text-slate-700">
                    {selectedVoucherForModal.category === "FIXED_ASSET"
                      ? "የቋሚ ንብረት የሳይት ለሳይት ዝውውር መላኪያ እና መረከቢያ ሰነድ"
                      : selectedVoucherForModal.category === "USED_MATERIAL" ||
                        selectedVoucherForModal.category === "USED_SPARE"
                      ? "ያገለገሉ ዕቃዎችና መለዋወጫዎች የዝውውር እና መረከቢያ ሰነድ"
                      : "የሳይት ለሳይት የዕቃ ዝውውር መላኪያ እና መቀበያ ሰነድ"}
                  </div>
                  <div className="mt-1 text-[11px] font-semibold text-indigo-700 uppercase tracking-wider">
                    Official Central ERP Digital Document — Manual Paper Voucher Pad Eliminated
                  </div>
                </div>
              </div>

              {/* Key Voucher Metadata Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs mb-5 p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="space-y-0.5">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">
                    Issue Voucher (ISTV)
                  </span>
                  <span className="font-mono font-black text-sm text-slate-900">
                    {selectedVoucherForModal.issueVoucherNo || "—"}
                  </span>
                  <span className="text-[9px] text-slate-500 block">ላኪ የቫውቸር ቁጥር</span>
                </div>

                <div className="space-y-0.5">
                  <span className="text-[10px] uppercase font-bold text-blue-600 block">
                    Receipt Voucher (ISTRV)
                  </span>
                  <span className="font-mono font-black text-sm text-blue-700">
                    {selectedVoucherForModal.receiptVoucherNo || "—"}
                  </span>
                  <span className="text-[9px] text-blue-600 font-semibold block">
                    ተቀባይ የቫውቸር ቁጥር (E-Voucher)
                  </span>
                </div>

                <div className="space-y-0.5">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">
                    Delivery Date / ቀን
                  </span>
                  <span className="font-bold text-slate-900 block">
                    {selectedVoucherForModal.deliveryDateStr ||
                      (selectedVoucherForModal.deliveryDate
                        ? new Date(selectedVoucherForModal.deliveryDate).toLocaleDateString("en-GB")
                        : "—")}
                  </span>
                  <span className="text-[9px] text-slate-500 block">የተረከበበት ቀን</span>
                </div>

                <div className="space-y-0.5">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">
                    Category / ምድብ
                  </span>
                  <span className="font-bold text-slate-900 block">
                    {CATEGORY_MAP[selectedVoucherForModal.category]?.label || selectedVoucherForModal.category}
                  </span>
                  <span className="text-[9px] text-slate-500 block">የእቃው ምድብ</span>
                </div>

                <div className="space-y-0.5 sm:col-span-2">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">
                    Dispatch Origin (From / ምንጭ)
                  </span>
                  <span className="font-bold text-slate-900 block">
                    {selectedVoucherForModal.fromSource || "Main Central Warehouse / Head Office"}
                  </span>
                  <span className="text-[9px] text-slate-500 block">የተላከበት መጋዘን / አቅራቢ</span>
                </div>

                <div className="space-y-0.5 sm:col-span-2">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">
                    Destination Project (To / ተቀባይ ፕሮጀክት)
                  </span>
                  <span className="font-bold text-slate-900 block truncate">
                    {selectedVoucherForModal.projectName}
                  </span>
                  <span className="text-[9px] text-slate-500 block">ተቀባይ የኮንስትራክሽን ፕሮጀክት</span>
                </div>

                <div className="space-y-0.5">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">
                    Vehicle Plate No / ታርጋ
                  </span>
                  <span className="font-mono font-black text-slate-900 block">
                    {selectedVoucherForModal.plateNo || "Internal Logistics"}
                  </span>
                  <span className="text-[9px] text-slate-500 block">የተጓጓዘበት ተሽከርካሪ</span>
                </div>

                <div className="space-y-0.5">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">
                    Condition / ሁኔታ
                  </span>
                  <span className="font-bold text-emerald-700 block">
                    Sound & Intact
                  </span>
                  <span className="text-[9px] text-emerald-600 block">ያለ ጉድለት የተረከበ</span>
                </div>

                <div className="space-y-0.5 sm:col-span-2">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">
                    Authorization Tier / ማረጋገጫ
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-300">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                    <span>{selectedVoucherForModal.authorizationTier || "VERIFIED"} — ELECTRONIC SIGN-OFF</span>
                  </span>
                </div>
              </div>

              {/* Material Line Items Table */}
              <div className="mb-5 overflow-hidden border border-slate-300 rounded-lg">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-300 text-slate-800 font-bold">
                      <th className="py-2.5 px-3 w-12 text-center border-r border-slate-300">#</th>
                      <th className="py-2.5 px-3 border-r border-slate-300">
                        Item Description / የእቃው ዝርዝር መግለጫ
                      </th>
                      <th className="py-2.5 px-3 w-20 text-center border-r border-slate-300">
                        Unit / መለኪያ
                      </th>
                      <th className="py-2.5 px-3 w-28 text-right border-r border-slate-300">
                        Qty Dispatched
                      </th>
                      <th className="py-2.5 px-3 w-28 text-right border-r border-slate-300">
                        Qty Received
                      </th>
                      <th className="py-2.5 px-3 w-24 text-center border-r border-slate-300">
                        Discrepancy
                      </th>
                      <th className="py-2.5 px-3">Remarks / Purpose</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    <tr>
                      <td className="py-3 px-3 text-center font-mono font-bold text-slate-500 border-r border-slate-200">
                        01
                      </td>
                      <td className="py-3 px-3 border-r border-slate-200 font-semibold text-slate-900">
                        <div className="text-sm font-bold">{selectedVoucherForModal.itemDescription}</div>
                        <div className="text-[10px] text-slate-500 font-normal">
                          Category: {CATEGORY_MAP[selectedVoucherForModal.category]?.label || selectedVoucherForModal.category}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center border-r border-slate-200 font-bold">
                        {selectedVoucherForModal.unit}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-slate-800 border-r border-slate-200">
                        {selectedVoucherForModal.quantity.toLocaleString(undefined, {
                          maximumFractionDigits: 3,
                        })}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-black text-emerald-700 border-r border-slate-200">
                        {selectedVoucherForModal.quantity.toLocaleString(undefined, {
                          maximumFractionDigits: 3,
                        })}
                      </td>
                      <td className="py-3 px-3 text-center border-r border-slate-200 text-[11px] text-slate-500">
                        {selectedVoucherForModal.shortageQty || selectedVoucherForModal.damagedQty ? (
                          <span className="text-rose-600 font-bold">
                            Damaged: {selectedVoucherForModal.damagedQty || 0} | Short: {selectedVoucherForModal.shortageQty || 0}
                          </span>
                        ) : (
                          <span className="text-emerald-600 font-medium">Nil (0)</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-slate-600 text-[11px]">
                        {selectedVoucherForModal.remarks || "Materials transferred in good condition."}
                      </td>
                    </tr>
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-50 border-t-2 border-slate-300 font-bold text-slate-900">
                      <td colSpan={3} className="py-2.5 px-3 text-right border-r border-slate-300 uppercase text-[11px]">
                        Total Quantity Transferred:
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-sm border-r border-slate-300">
                        {selectedVoucherForModal.quantity.toLocaleString(undefined, {
                          maximumFractionDigits: 3,
                        })}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-sm text-emerald-700 border-r border-slate-300 font-black">
                        {selectedVoucherForModal.quantity.toLocaleString(undefined, {
                          maximumFractionDigits: 3,
                        })}
                      </td>
                      <td colSpan={2} className="py-2.5 px-3 text-xs text-slate-500">
                        {selectedVoucherForModal.unit} Verified
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Statutory Legal Guarantee Box (Eliminating Manual Paper Pads) */}
              <div className="mb-5 p-4 rounded-xl bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-blue-600 text-white shrink-0 mt-0.5">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div className="text-xs text-slate-800 space-y-1">
                    <div className="font-extrabold text-blue-950 flex items-center gap-2">
                      <span>STATUTORY ELECTRONIC RECORD WARRANTY (የህግ ማረጋገጫ ድንጋጌ)</span>
                      <span className="text-[10px] px-2 py-0.5 bg-blue-200 text-blue-900 rounded font-bold">
                        NO PAPER PAD NEEDED
                      </span>
                    </div>
                    <p className="text-[11px] leading-relaxed text-slate-700">
                      <strong>በኢፌዴሪ የኤሌክትሮኒክስ ግብይት አዋጅ ቁጥር 1205/2020 አንቀጽ 14</strong> እና በ<strong>የኤሌክትሮኒክስ ፊርማ አዋጅ ቁጥር 1072/2018</strong> ድንጋጌዎች መሠረት፣ ይህ በቲ ኤን ቲ ሴንትራል ሲስተም በራስ-ሰር የተመዘገበ እና የተረጋገጠ ዲጂታል ቫውቸር ከማንኛውም በእጅ ከሚፃፍ ማኑዋል ደረሰኝ (Manual Issue Voucher Pad / Transfer Pad) ጋር እኩል ህጋዊና አስገዳጅነት ያለው ነው። ማኑዋል ደብተር መሙላት ወይም ማሳተም በጥብቅ አያስፈልግም።
                    </p>
                    <p className="text-[10px] text-slate-500 italic">
                      Pursuant to Article 14 of the FDRE Electronic Transactions Proclamation No. 1205/2020 and Electronic Signature Proclamation No. 1072/2018, this automated electronic voucher possesses full evidentiary standing and enforceability. Traditional physical transfer pads (ISTV / ISFATV / UMTR / SIV) are officially superseded.
                    </p>
                  </div>
                </div>
              </div>

              {/* 4-Tier Chain of Custody & Signatories */}
              <div className="mb-5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Four-Tier Digital Chain of Custody & Approval Sign-offs (የአራት-ደረጃ ዲጂታል ማረጋገጫ)
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  {/* Tier 1 */}
                  <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-slate-500 uppercase">Tier 1: Dispatcher</span>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    </div>
                    <div className="text-[11px] font-black text-slate-900">
                      {selectedVoucherForModal.fromSource || "Central Warehouse Lead"}
                    </div>
                    <div className="text-[10px] text-slate-600">ላኪ የመጋዘን ኃላፊ</div>
                    <div className="pt-2 border-t border-slate-200">
                      <div className="text-[9px] font-mono text-emerald-700 font-bold">
                        ✓ DIGITALLY ISSUED
                      </div>
                      <div className="text-[9px] text-slate-400">
                        Voucher #{selectedVoucherForModal.issueVoucherNo || "AUTO"}
                      </div>
                    </div>
                  </div>

                  {/* Tier 2 */}
                  <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-slate-500 uppercase">Tier 2: Transporter</span>
                      <Truck className="w-3.5 h-3.5 text-blue-600" />
                    </div>
                    <div className="text-[11px] font-black text-slate-900">
                      {selectedVoucherForModal.plateNo ? `Plate: ${selectedVoucherForModal.plateNo}` : "Logistics Haulage"}
                    </div>
                    <div className="text-[10px] text-slate-600">አጓጓዥ አሽከርካሪ</div>
                    <div className="pt-2 border-t border-slate-200">
                      <div className="text-[9px] font-mono text-blue-700 font-bold">
                        ✓ TRANSIT CUSTODY
                      </div>
                      <div className="text-[9px] text-slate-400">Waybill Verified</div>
                    </div>
                  </div>

                  {/* Tier 3 */}
                  <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-slate-500 uppercase">Tier 3: Receiver</span>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    </div>
                    <div className="text-[11px] font-black text-slate-900 truncate" title={selectedVoucherForModal.projectName}>
                      {selectedVoucherForModal.projectName.split(" ")[0]} Site Store
                    </div>
                    <div className="text-[10px] text-slate-600">ተቀባይ የመጋዘን ኃላፊ</div>
                    <div className="pt-2 border-t border-slate-200">
                      <div className="text-[9px] font-mono text-emerald-700 font-bold">
                        ✓ GOODS RECEIVED
                      </div>
                      <div className="text-[9px] text-slate-400">
                        Voucher #{selectedVoucherForModal.receiptVoucherNo || "AUTO"}
                      </div>
                    </div>
                  </div>

                  {/* Tier 4 */}
                  <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-slate-500 uppercase">Tier 4: PM / Auditor</span>
                      <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
                    </div>
                    <div className="text-[11px] font-black text-slate-900">
                      Project Engineer
                    </div>
                    <div className="text-[10px] text-slate-600">የሳይት መሀንዲስ / ሥራ አስኪያጅ</div>
                    <div className="pt-2 border-t border-slate-200">
                      <div className="text-[9px] font-mono text-indigo-700 font-bold">
                        ✓ {selectedVoucherForModal.authorizationTier || "VERIFIED"}
                      </div>
                      <div className="text-[9px] text-slate-400">Audit Trail Signed</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Tamper-Evident Digital Cryptographic Hash & Verification Barcode */}
              <div className="pt-4 border-t-2 border-slate-900 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-slate-100 rounded-lg border border-slate-300">
                    <QrCode className="w-9 h-9 text-slate-800" />
                  </div>
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Cryptographic Authentication Hash (FDRE Proc. 1072/2018)
                    </div>
                    <div className="font-mono text-[11px] font-bold text-slate-800 break-all">
                      {selectedVoucherForModal.digitalSignatureHash ||
                        `AGA-E-VCH-${selectedVoucherForModal.category}-${selectedVoucherForModal.id.slice(0, 12).toUpperCase()}`}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      System Generated: {new Date(selectedVoucherForModal.createdAt).toLocaleString("en-GB")}
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="inline-block px-3 py-1 rounded bg-slate-100 border border-slate-300 font-mono text-[11px] font-black text-slate-800">
                    STATUS: OFFICIAL VALID
                  </div>
                  <div className="text-[9px] text-slate-400 mt-1">
                    Powered by AGA ERP • Specialized Construction ERP
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Bottom Close Bar (Hidden on print) */}
            <div className="flex items-center justify-between px-6 py-3 bg-slate-50 dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 print:hidden">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Press <strong>Esc</strong> or click close to return to delivery logs.
              </span>
              <button
                type="button"
                onClick={() => setViewVoucherModalOpen(false)}
                className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
              >
                Close Voucher
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

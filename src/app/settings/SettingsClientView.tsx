"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Server,
  Building2,
  Percent,
  Database,
  Shield,
  ShieldCheck,
  ShieldAlert,
  Key,
  Users,
  User,
  Lock,
  CheckCircle2,
  AlertCircle,
  Clock,
  Calendar,
  Layers,
  Search,
  Filter,
  FileSpreadsheet,
  Printer,
  ExternalLink,
  ChevronRight,
  Activity,
  FileText,
  Sparkles,
  Scale,
  HardHat,
  Terminal,
  Sliders,
  Globe,
  Award,
  Save,
  Upload,
  Image as ImageIcon,
  RotateCcw,
  Crop,
  Palette,
  Eye,
  CheckCheck,
} from "lucide-react";
import DiagnosticButton from "./DiagnosticButton";
import { DatabaseExportPanel } from "./DatabaseExportPanel";
import { CompanyLetterhead } from "@/components/common/CompanyLetterhead";
import { CompanyLogo, dispatchCompanyLogoUpdate } from "@/components/common/CompanyLogo";
import { PhotoCropperModal } from "@/components/common/PhotoCropperModal";
import { DisplayStudioWorkspace } from "@/components/common/DisplayStudioModal";
import { dispatchCompanySettingsUpdate } from "@/components/common/useCompanySettings";
import { updateCompanySettings } from "./actions";
import {
  ETHIOPIAN_MONTHS,
  STATUTORY_ETHIOPIAN_HOLIDAYS,
  formatEthiopianDate,
  formatEthiopianDateTime,
  getEthiopianTime,
  toGeezNumeral,
  ethiopianToGregorian,
} from "@/lib/ethiopianCalendar";

export interface SerializedAuditLog {
  id: string;
  action: string;
  entity: string;
  entityId: string | null;
  userId: string | null;
  userName: string;
  timestamp: string;
  changes: any;
}

export interface SettingsMetrics {
  projectCount: number;
  activeProjectCount: number;
  employeeCount: number;
  poCount: number;
  docCount: number;
  subcontractorCount: number;
  certCount: number;
  totalAuditCount: number;
  userCount: number;
  roleCount: number;
  dbHealth?: {
    healthy: boolean;
    latencyMs: number;
    engineLabel: string;
    versionDetail: string;
    databaseName: string;
    serverName: string;
    schemaName: string;
    endpoint: string;
  };
}

export interface CompanySettingsData {
  companyNameEn: string;
  companyNameAm: string;
  grade: string;
  tinNumber: string;
  vatNumber: string;
  phone: string;
  fax: string;
  poBox: string;
  email: string;
  address: string;
  mottoEn: string;
  mottoAm: string;
  vatRate: number;
  whtRate: number;
  whtNonTinRate: number;
  pensionEmpRate: number;
  pensionOrgRate: number;
  retentionRate: number;
  defaultSignatoryName: string;
  defaultSignatoryTitle: string;
  hrSignatoryName: string;
  hrSignatoryTitle: string;
  showIsoBadges: boolean;
  showAmharicHeader: boolean;
  showFooterSwoosh: boolean;
  showWatermark: boolean;
  watermarkText: string;
  headerAccentColor: string;
  refPrefix: string;
  letterheadStyle?: string;
  logoUrl?: string | null;
  headerImageUrl?: string | null;
  footerImageUrl?: string | null;
  fullLetterheadUrl?: string | null;
}

const ALL_SUPPORTED_FORMATS = "image/*,.png,.jpg,.jpeg,.webp,.svg,.gif,.bmp,.tiff,.tif,.ico,.avif,.jfif,.pdf";
const CROP_SUPPORTED_FORMATS = "image/*,.png,.jpg,.jpeg,.webp,.svg,.gif,.bmp,.tiff,.tif,.ico,.avif,.jfif";

export interface SettingsClientViewProps {
  auditLogs: SerializedAuditLog[];
  metrics: SettingsMetrics;
  initialSettings?: CompanySettingsData;
}

export function SettingsClientView({
  auditLogs,
  metrics,
  initialSettings,
}: SettingsClientViewProps) {
  const [activeTab, setActiveTab] = useState<
    "company" | "statutory" | "security" | "telemetry" | "audit" | "printTemplate" | "calendar" | "displayStudio"
  >("company");

  const [formSettings, setFormSettings] = useState<CompanySettingsData>(
    initialSettings || {
      companyNameEn: "GENERAL CONTRACTOR & ENGINEERING ENTERPRISE",
      companyNameAm: "ጠቅላይ ተቋራጭና ኢንጂነሪንግ ኢንተርፕራይዝ",
      grade: "Grade 1 General Contractor (GC-1 / BC-1)",
      tinNumber: "0048192841",
      vatNumber: "9812749102",
      phone: "+251 11-663-12-60 / +251 11-662-00-86 / +251 11-639-13-69",
      fax: "0116-63-12-63",
      poBox: "190038",
      email: "info@contractor.et",
      address: "Bole Sub-City, Addis Ababa, Ethiopia",
      mottoEn: "Building Excellence, Managing Growth.",
      mottoAm: "የጥራት ሥራ አመራረትና ዕድገት",
      vatRate: 15.0,
      whtRate: 2.0,
      whtNonTinRate: 30.0,
      pensionEmpRate: 7.0,
      pensionOrgRate: 11.0,
      retentionRate: 5.0,
      defaultSignatoryName: "ኢንጂነር ተስፋዬ ወልዴ",
      defaultSignatoryTitle: "ዋና ሥራ አስኪያጅ (General Manager)",
      hrSignatoryName: "አቶ አበበ ከበደ",
      hrSignatoryTitle: "የሰው ኃይል አስተዳደርና ልማት መምሪያ ኃላፊ",
      showIsoBadges: true,
      showAmharicHeader: true,
      showFooterSwoosh: true,
      showWatermark: false,
      watermarkText: "OFFICIAL",
      headerAccentColor: "#f59e0b",
      refPrefix: "AGA/ERP/",
      letterheadStyle: "GRAPHIC_BANNER",
      logoUrl: "/images/company/aga-logo.png",
      headerImageUrl: "/images/company/aga-header.png",
      footerImageUrl: "/images/company/aga-footer.png",
      fullLetterheadUrl: "/images/company/aga-letterhead-full.png",
    }
  );

  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState("");
  const [uploadingTarget, setUploadingTarget] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Photo Cropper Studio State
  const [cropperConfig, setCropperConfig] = useState<{
    isOpen: boolean;
    imageSrc: string;
    target: "logo" | "header" | "footer" | "full";
    title?: string;
  }>({
    isOpen: false,
    imageSrc: "",
    target: "logo",
  });
  const [previewDocType, setPreviewDocType] = useState<"letter" | "ipc" | "siv" | "payslip">("letter");

  const handleInitiateUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    target: "header" | "footer" | "full" | "logo"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // PDF files cannot be rendered on HTML canvas inside the photo cropper.
    // Automatically redirect PDF uploads to direct simple upload with instant 300 DPI high-res conversion.
    if (file.name.toLowerCase().endsWith(".pdf")) {
      handleDirectSimpleUpload(file, target);
      try {
        e.target.value = "";
      } catch {}
      return;
    }

    const url = URL.createObjectURL(file);
    setCropperConfig({
      isOpen: true,
      imageSrc: url,
      target,
      title:
        target === "logo"
          ? "Crop Company Logo & Seal (1:1 / Circle Mask)"
          : target === "header"
          ? "Crop Official Header Banner (6:1 / 8:1 / 4:1)"
          : target === "footer"
          ? "Crop Fluid Footer Wave Ribbon (8:1 / 10:1)"
          : "Crop Complete Letterhead Stationery (A4 / Free)",
    });
    try {
      e.target.value = "";
    } catch {}
  };

  const handleOpenCropperForExisting = (target: "header" | "footer" | "full" | "logo") => {
    let src = "";
    if (target === "logo") src = formSettings.logoUrl || "/images/company/aga-logo.png";
    else if (target === "header") src = formSettings.headerImageUrl || "/images/company/aga-header.png";
    else if (target === "footer") src = formSettings.footerImageUrl || "/images/company/aga-footer.png";
    else src = formSettings.fullLetterheadUrl || "/images/company/aga-letterhead-full.png";

    setCropperConfig({
      isOpen: true,
      imageSrc: src,
      target,
      title:
        target === "logo"
          ? "Re-Crop Active Company Logo & Seal"
          : target === "header"
          ? "Re-Crop Active Header Banner"
          : target === "footer"
          ? "Re-Crop Active Footer Ribbon"
          : "Re-Crop Letterhead Stationery",
    });
  };

  const handleApplyCroppedAsset = async (blob: Blob, dataUrl: string) => {
    const target = cropperConfig.target;
    setUploadingTarget(target);
    setUploadError(null);

    const formData = new FormData();
    formData.append("file", blob, `aga-${target}-cropped-${Date.now()}.png`);
    formData.append("target", target);

    try {
      const res = await fetch("/api/upload/letterhead", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (data.success) {
        const timestamp = Date.now();
        if (target === "logo") {
          const rawUrl = data.url || "/images/company/aga-logo.png";
          const newLogo = `${rawUrl}?t=${timestamp}`;
          setFormSettings((prev) => ({
            ...prev,
            logoUrl: newLogo,
          }));
          dispatchCompanyLogoUpdate(newLogo);
          setSaveSuccessMsg("Company Logo cropped & updated dynamically across all prints, reports, and headers!");
        } else {
          const buster = `?t=${timestamp}`;
          setFormSettings((prev) => ({
            ...prev,
            letterheadStyle: data.settings?.letterheadStyle || (target === "full" ? "FULL_STATIONERY" : "GRAPHIC_BANNER"),
            headerImageUrl: data.settings?.headerImageUrl ? `${data.settings.headerImageUrl}${buster}` : (target === "header" ? `${data.url}${buster}` : prev.headerImageUrl),
            footerImageUrl: data.settings?.footerImageUrl ? `${data.settings.footerImageUrl}${buster}` : (target === "footer" ? `${data.url}${buster}` : prev.footerImageUrl),
            fullLetterheadUrl: data.settings?.fullLetterheadUrl ? `${data.settings.fullLetterheadUrl}${buster}` : (target === "full" ? `${data.url}${buster}` : prev.fullLetterheadUrl),
          }));
          setSaveSuccessMsg(`Letterhead ${target} cropped & saved successfully!`);
        }
        setTimeout(() => setSaveSuccessMsg(""), 6000);
      } else {
        const msg = data.message || "Failed to upload cropped image.";
        setUploadError(msg);
        alert(`Upload error: ${msg}`);
      }
    } catch (err: any) {
      const msg = err?.message || "Upload network error";
      setUploadError(msg);
      alert(`Upload error: ${msg}`);
    } finally {
      setUploadingTarget(null);
    }
  };

  // Drag-and-drop state for fast drop upload
  const [dragOverTarget, setDragOverTarget] = useState<string | null>(null);

  const handleDragOver = (e: React.DragEvent, target: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (dragOverTarget !== target) {
      setDragOverTarget(target);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverTarget(null);
  };

  const handleDrop = (
    e: React.DragEvent,
    target: "header" | "footer" | "full" | "logo"
  ) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverTarget(null);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      handleDirectSimpleUpload(files[0], target);
    }
  };

  const handleDirectSimpleUpload = async (
    fileOrEvent: File | React.ChangeEvent<HTMLInputElement> | any,
    target: "header" | "footer" | "full" | "logo"
  ) => {
    let file: File | undefined;
    let inputEl: HTMLInputElement | null = null;

    if (fileOrEvent instanceof File) {
      file = fileOrEvent;
    } else if (fileOrEvent?.target?.files?.[0]) {
      inputEl = fileOrEvent.target as HTMLInputElement;
      file = fileOrEvent.target.files[0];
    } else if (fileOrEvent?.dataTransfer?.files?.[0]) {
      file = fileOrEvent.dataTransfer.files[0];
    }

    if (!file) {
      console.warn("handleDirectSimpleUpload: No valid file selected");
      return;
    }

    setUploadingTarget(target);
    setUploadError(null);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("target", target);

    try {
      const res = await fetch("/api/upload/letterhead", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (data.success) {
        const timestamp = Date.now();
        if (target === "logo") {
          const rawUrl = data.url || "/images/company/aga-logo.png";
          const newLogo = `${rawUrl}?t=${timestamp}`;
          setFormSettings((prev) => ({
            ...prev,
            logoUrl: newLogo,
          }));
          dispatchCompanyLogoUpdate(newLogo);
          setSaveSuccessMsg("Company Logo uploaded and updated in real-time across all reports, headers, and previews!");
        } else {
          const buster = `?t=${timestamp}`;
          setFormSettings((prev) => ({
            ...prev,
            letterheadStyle: data.settings?.letterheadStyle || (target === "full" ? "FULL_STATIONERY" : "GRAPHIC_BANNER"),
            headerImageUrl: data.settings?.headerImageUrl ? `${data.settings.headerImageUrl}${buster}` : (target === "header" ? `${data.url}${buster}` : prev.headerImageUrl),
            footerImageUrl: data.settings?.footerImageUrl ? `${data.settings.footerImageUrl}${buster}` : (target === "footer" ? `${data.url}${buster}` : prev.footerImageUrl),
            fullLetterheadUrl: data.settings?.fullLetterheadUrl ? `${data.settings.fullLetterheadUrl}${buster}` : (target === "full" ? `${data.url}${buster}` : prev.fullLetterheadUrl),
          }));
          setSaveSuccessMsg(
            `Company letterhead ${target === "header" ? "Header Banner" : target === "footer" ? "Footer Ribbon" : "Stationery"} uploaded and applied successfully!`
          );
        }
        setTimeout(() => setSaveSuccessMsg(""), 6000);
      } else {
        const msg = data.message || `Failed to upload ${target}`;
        setUploadError(msg);
        alert(`Upload failed: ${msg}`);
      }
    } catch (err: any) {
      const msg = err?.message || "Upload network error";
      setUploadError(msg);
      alert(`Upload network error: ${msg}`);
    } finally {
      setUploadingTarget(null);
      if (inputEl) {
        try {
          inputEl.value = "";
        } catch {}
      }
    }
  };

  const handleResetLogo = async () => {
    if (!confirm("Reset company logo to default AGA emblem?")) return;
    setUploadingTarget("logo");
    setUploadError(null);
    try {
      const res = await fetch("/api/company/logo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reset: true }),
      });
      const data = await res.json();
      if (data.success) {
        const defaultUrl = "/images/company/aga-logo.png";
        setFormSettings((prev) => ({ ...prev, logoUrl: defaultUrl }));
        dispatchCompanyLogoUpdate(defaultUrl);
        setSaveSuccessMsg("Company logo restored to official default.");
        setTimeout(() => setSaveSuccessMsg(""), 5000);
      }
    } catch (err: any) {
      setUploadError(err?.message || "Failed to reset logo");
    } finally {
      setUploadingTarget(null);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingSettings(true);
    setSaveSuccessMsg("");
    try {
      const res = await updateCompanySettings(formSettings);
      if (res.success) {
        dispatchCompanySettingsUpdate(formSettings);
        setSaveSuccessMsg("Corporate settings & print template saved successfully!");
        setTimeout(() => setSaveSuccessMsg(""), 5000);
      } else {
        alert(res.error || "Failed to update settings");
      }
    } catch (err: any) {
      alert(err?.message || "Failed to update settings");
    } finally {
      setIsSavingSettings(false);
    }
  };
  const [searchQuery, setSearchQuery] = useState("");
  const [actionFilter, setActionFilter] = useState("ALL");
  const [entityFilter, setEntityFilter] = useState("ALL");

  // Distinct entities for audit filtering
  const distinctEntities = useMemo(() => {
    const set = new Set<string>();
    auditLogs.forEach((l) => {
      if (l.entity) set.add(l.entity);
    });
    return ["ALL", ...Array.from(set)];
  }, [auditLogs]);

  // Distinct action prefixes
  const distinctActions = useMemo(() => {
    const set = new Set<string>();
    auditLogs.forEach((l) => {
      const prefix = l.action.split("_")[0];
      if (prefix) set.add(prefix);
    });
    return ["ALL", ...Array.from(set)];
  }, [auditLogs]);

  // Filtered audit logs
  const filteredAuditLogs = useMemo(() => {
    return auditLogs.filter((log) => {
      if (entityFilter !== "ALL" && log.entity !== entityFilter) return false;
      if (actionFilter !== "ALL" && !log.action.startsWith(actionFilter))
        return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const actionMatch = log.action.toLowerCase().includes(q);
        const entityMatch = log.entity.toLowerCase().includes(q);
        const userMatch = log.userName.toLowerCase().includes(q);
        const entityIdMatch = log.entityId?.toLowerCase().includes(q);
        const changesMatch = JSON.stringify(log.changes || {})
          .toLowerCase()
          .includes(q);
        return (
          actionMatch ||
          entityMatch ||
          userMatch ||
          entityIdMatch ||
          changesMatch
        );
      }
      return true;
    });
  }, [auditLogs, entityFilter, actionFilter, searchQuery]);

  // CSV Export for Audit Logs
  const handleExportCSV = () => {
    const headers = [
      "Timestamp",
      "Actor",
      "Action",
      "Entity",
      "Entity_ID",
      "Payload_Summary",
    ];
    const rows = filteredAuditLogs.map((l) => [
      l.timestamp,
      `"${l.userName.replace(/"/g, '""')}"`,
      `"${l.action.replace(/"/g, '""')}"`,
      `"${l.entity.replace(/"/g, '""')}"`,
      `"${(l.entityId || "").replace(/"/g, '""')}"`,
      `"${JSON.stringify(l.changes || {}).replace(/"/g, '""')}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    link.setAttribute("download", `AGA_SYSTEM_AUDIT_LOGS_${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Top Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-gray-200 dark:border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider mb-1">
            <Server className="w-3.5 h-3.5" />
            Enterprise Administration & Corporate Governance
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2.5">
            System Settings & Statutory Control
            <span className="inline-flex items-center gap-1 text-xs font-medium bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 px-2.5 py-0.5 rounded-full border border-emerald-300 dark:border-emerald-800">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              Operational v2.0
            </span>
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-gray-500 dark:text-gray-400 max-w-3xl">
            Centralized corporate profile, Ethiopian fiscal policies (VAT 15%, WHT 3%, POEPA 18%), RBAC security matrices, SQL Server engine telemetry, and immutable audit trails.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => {
              setActiveTab("telemetry");
              setTimeout(() => {
                document
                  .getElementById("database-export-studio")
                  ?.scrollIntoView({ behavior: "smooth" });
              }, 80);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-900/60 rounded-lg shadow-sm hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition cursor-pointer"
            title="Full SQL Server Database Export & Backup Studio"
          >
            <Database className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span>Full DB Export</span>
          </button>

          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 rounded-lg shadow-sm hover:bg-gray-50 dark:hover:bg-slate-800 transition"
            title="Print Executive Configuration Report"
          >
            <Printer className="w-4 h-4 text-gray-500" />
            <span className="hidden md:inline">Print Report</span>
          </button>

          <Link
            href="/settings/roles"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/60 rounded-lg shadow-sm hover:bg-blue-100 dark:hover:bg-blue-900/50 transition"
          >
            <Shield className="w-4 h-4 text-blue-600" />
            <span>Manage Roles ({metrics.roleCount})</span>
          </Link>

          <Link
            href="/settings/audit-logs"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg shadow-sm transition"
          >
            <Clock className="w-4 h-4" />
            <span>Full Audit Logs</span>
          </Link>
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: System Engine Health */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
              Database Engine Status
            </p>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mt-1 flex items-center gap-2">
              {metrics.dbHealth?.engineLabel || "SQL Server"}
              <span
                className={`w-2.5 h-2.5 rounded-full animate-pulse ${
                  metrics.dbHealth?.healthy !== false ? "bg-emerald-500" : "bg-rose-500"
                }`}
              />
            </h3>
            <div
              className={`flex items-center gap-1 mt-1 text-xs font-semibold ${
                metrics.dbHealth?.healthy !== false
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-rose-600 dark:text-rose-400"
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>
                {metrics.dbHealth?.healthy !== false
                  ? `Healthy • ${metrics.dbHealth?.latencyMs ?? 0}ms (${metrics.dbHealth?.databaseName || "SQL Server"})`
                  : "Connection Degraded"}
              </span>
            </div>
          </div>
          <div
            className={`p-2.5 rounded-xl ${
              metrics.dbHealth?.healthy !== false
                ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400"
                : "bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400"
            }`}
          >
            <Database className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 2: Statutory Tax Compliance */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
              Statutory Fiscal Policies
            </p>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mt-1">
              100% Compliant
            </h3>
            <div className="flex items-center gap-1 mt-1 text-xs text-blue-600 dark:text-blue-400 font-medium">
              <Scale className="w-3.5 h-3.5" />
              <span>VAT 15% • WHT 3% • POEPA 18%</span>
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400">
            <Percent className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 3: Audit Trail Events */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
              Immutable Audit Events
            </p>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mt-1">
              {metrics.totalAuditCount.toLocaleString()}
            </h3>
            <div className="flex items-center gap-1 mt-1 text-xs text-indigo-600 dark:text-indigo-400 font-medium">
              <Clock className="w-3.5 h-3.5" />
              <span>Recorded System Mutations</span>
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 4: Security Identity & Access */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
              Authorized Users & Roles
            </p>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mt-1">
              {metrics.userCount} Users / {metrics.roleCount} Roles
            </h3>
            <div className="flex items-center gap-1 mt-1 text-xs text-purple-600 dark:text-purple-400 font-medium">
              <Key className="w-3.5 h-3.5" />
              <span>RBAC Strict Least-Privilege</span>
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400">
            <Users className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Interactive Tabs Navigation */}
      <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 dark:border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab("company")}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
            activeTab === "company"
              ? "bg-blue-600 text-white shadow-sm"
              : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
          }`}
        >
          <Building2 className="w-3.5 h-3.5" />
          Corporate Profile & Yards
        </button>

        <button
          onClick={() => setActiveTab("statutory")}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
            activeTab === "statutory"
              ? "bg-blue-600 text-white shadow-sm"
              : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
          }`}
        >
          <Scale className="w-3.5 h-3.5" />
          Ethiopian Statutory Tax & Fiscal Matrix
        </button>

        <button
          onClick={() => setActiveTab("security")}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
            activeTab === "security"
              ? "bg-blue-600 text-white shadow-sm"
              : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5" />
          RBAC Security Policies
        </button>

        <button
          onClick={() => setActiveTab("telemetry")}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
            activeTab === "telemetry"
              ? "bg-blue-600 text-white shadow-sm"
              : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
          }`}
        >
          <Activity className="w-3.5 h-3.5" />
          System Telemetry & Live Diagnostics
        </button>

        <button
          onClick={() => setActiveTab("audit")}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
            activeTab === "audit"
              ? "bg-blue-600 text-white shadow-sm"
              : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          Audit Event Stream ({filteredAuditLogs.length})
        </button>

        <button
          onClick={() => setActiveTab("printTemplate")}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
            activeTab === "printTemplate"
              ? "bg-blue-600 text-white shadow-sm"
              : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
          }`}
        >
          <Printer className="w-3.5 h-3.5 text-amber-500" />
          Letterhead &amp; Print Template Studio
        </button>

        <button
          onClick={() => setActiveTab("calendar")}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
            activeTab === "calendar"
              ? "bg-emerald-600 text-white shadow-sm"
              : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
          }`}
        >
          <Calendar className="w-3.5 h-3.5 text-emerald-400" />
          የኢትዮጵያ ዘመን እና ሰዓት አቆጣጠር (Calendar &amp; Time)
        </button>

        <button
          onClick={() => setActiveTab("displayStudio")}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
            activeTab === "displayStudio"
              ? "bg-indigo-600 text-white shadow-sm"
              : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
          }`}
        >
          <Palette className="w-3.5 h-3.5 text-indigo-400" />
          Display &amp; Graphics Style Studio
        </button>

        <Link
          href="/settings/profile"
          className="flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-lg text-blue-700 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/70 dark:text-blue-300 dark:hover:bg-blue-900/60 border border-blue-200 dark:border-blue-800 transition-colors sm:ml-auto shadow-2xs"
          title="Open My Personal Account & User Profile Management"
        >
          <User className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
          <span>My Personal Account &amp; Profile</span>
        </Link>
      </div>

      {/* Tab 1: Corporate Profile & Logistics Facilities */}
      {activeTab === "company" && (
        <div className="space-y-6">
          {/* Executive Multi-Company Architecture Banner */}
          <div className="p-4 rounded-xl bg-gradient-to-r from-amber-500/10 via-blue-500/10 to-slate-500/10 dark:from-amber-950/30 dark:via-blue-950/30 dark:to-slate-900 border border-amber-300 dark:border-amber-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 bg-amber-500 text-slate-950 rounded-xl font-black text-sm shadow-md shrink-0">
                AGA
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
                    AGA Construction ERP • Multi-Company Software Architecture
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
                    AGA Platform
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                  <strong>AGA</strong> is the specialized Construction ERP enterprise software suite. Built to support multiple construction enterprises, AGA ERP enables the System Administrator to independently configure each tenant company&apos;s name, logo, ISO headers, footers, and official document formats.
                </p>
                <p className="text-[11px] text-amber-700 dark:text-amber-400 font-semibold mt-1">
                  A — Adey · G — Geezawit · A — Aser • Building Excellence, Managing Growth.
                </p>
              </div>
            </div>
            <button
              onClick={() => setActiveTab("printTemplate")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-lg shadow-sm shrink-0 transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Customize Profile &amp; Templates</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Primary Corporate Identity */}
            <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-200 dark:border-slate-800 p-6">
              <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800 mb-5">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-blue-50 dark:bg-blue-950/60 text-blue-600 rounded-xl">
                    <Building2 className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                      {formSettings.companyNameEn || "GENERAL CONTRACTOR ENTERPRISE"}
                    </h2>
                    <p className="text-xs text-amber-600 dark:text-amber-400 font-semibold">
                      {formSettings.companyNameAm || "ጠቅላይ ተቋራጭና ኢንጂነሪንግ ኢንተርፕራይዝ"} • {formSettings.mottoAm || "የጥራት ሥራ አመራረትና ዕድገት"}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {formSettings.grade || "Grade 1 General Contractor (GC-1 / BC-1)"} • {formSettings.mottoEn || "Building Excellence, Managing Growth."}
                    </p>
                  </div>
                </div>
                <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 rounded-lg border border-amber-200 dark:border-amber-800">
                  <Award className="w-4 h-4" />
                  MoUDC Certified Grade 1
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-3.5 bg-gray-50 dark:bg-slate-800/50 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-gray-500 dark:text-gray-400 block mb-1">Tax Identification Number (TIN)</span>
                  <span className="font-mono font-bold text-base text-gray-900 dark:text-white">
                    {formSettings.tinNumber || "0048192841"}
                  </span>
                  <p className="text-[11px] text-gray-400 mt-1">Verified with FDRE Ministry of Revenues</p>
                </div>

                <div className="p-3.5 bg-gray-50 dark:bg-slate-800/50 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-gray-500 dark:text-gray-400 block mb-1">VAT Registration Number</span>
                  <span className="font-mono font-bold text-base text-gray-900 dark:text-white">
                    {formSettings.vatNumber || "9812749102"}
                  </span>
                  <p className="text-[11px] text-gray-400 mt-1">Standard Rate: {formSettings.vatRate?.toFixed(2) || "15.00"}% across all invoices</p>
                </div>

                <div className="p-3.5 bg-gray-50 dark:bg-slate-800/50 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-gray-500 dark:text-gray-400 block mb-1">Principal Registration License</span>
                  <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">MT/AA/14/673/2012</span>
                  <p className="text-[11px] text-gray-400 mt-1">Ministry of Trade & Regional Integration</p>
                </div>

                <div className="p-3.5 bg-gray-50 dark:bg-slate-800/50 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-gray-500 dark:text-gray-400 block mb-1">Base Reporting Currency</span>
                  <span className="font-bold text-blue-600 dark:text-blue-400 text-sm">ETB (Ethiopian Birr)</span>
                  <p className="text-[11px] text-gray-400 mt-1">National Bank of Ethiopia (NBE) Directives</p>
                </div>

                <div className="p-3.5 bg-gray-50 dark:bg-slate-800/50 rounded-lg border border-gray-100 dark:border-slate-800 sm:col-span-2">
                  <span className="text-gray-500 dark:text-gray-400 block mb-1">Corporate Headquarters & Registered Office</span>
                  <span className="font-medium text-gray-900 dark:text-white text-sm">
                    {formSettings.address || "AGA Headquarters, Bole Sub-City, Addis Ababa, Ethiopia"}
                  </span>
                  <p className="text-[11px] text-gray-400 mt-1">
                    Tel: {formSettings.phone || "+251 11-663-12-60"} • Email: {formSettings.email || "info@agaconstruction.et"}
                  </p>
                </div>
              </div>
            </div>

            {/* Fiscal Year & Operations Status */}
            <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-200 dark:border-slate-800 p-6 flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-4">
                  <Calendar className="w-4 h-4 text-blue-600" />
                  Fiscal Calendar & Operating Schedule
                </h3>

                <div className="space-y-3.5 text-xs">
                  <div className="flex justify-between py-1.5 border-b border-gray-100 dark:border-slate-800">
                    <span className="text-gray-500 dark:text-gray-400">Fiscal Period</span>
                    <span className="font-semibold text-gray-900 dark:text-white">Hamle 1 - Sene 30 (July 8 - July 7)</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-gray-100 dark:border-slate-800">
                    <span className="text-gray-500 dark:text-gray-400">Operating Calendar</span>
                    <span className="font-semibold text-gray-900 dark:text-white">Gregorian / Ethiopian Hybrid</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-gray-100 dark:border-slate-800">
                    <span className="text-gray-500 dark:text-gray-400">Standard Work Week</span>
                    <span className="font-semibold text-gray-900 dark:text-white">48 Hours (Mon - Sat)</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-gray-100 dark:border-slate-800">
                    <span className="text-gray-500 dark:text-gray-400">Accounting Standard</span>
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">IFRS for SMEs (AABE)</span>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span className="text-gray-500 dark:text-gray-400">Default Payment Terms</span>
                    <span className="font-semibold text-gray-900 dark:text-white">Net 30 Days (Direct Bank Transfer)</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-gray-100 dark:border-slate-800">
                <div className="p-3 bg-blue-50 dark:bg-blue-950/40 rounded-lg text-[11px] text-blue-800 dark:text-blue-300">
                  <span className="font-bold">AABE Registered:</span> Accounting & Audit Board of Ethiopia certified financial reporting format.
                </div>
              </div>
            </div>
          </div>

          {/* Logistics Depots & Facility Hubs */}
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-200 dark:border-slate-800 p-6">
            <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-4">
              <HardHat className="w-5 h-5 text-amber-600" />
              Strategic Depots, Yards & Fabrication Facilities
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <div className="p-4 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/40">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-gray-900 dark:text-white text-sm">Kality Central Depot</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                    Main Hub
                  </span>
                </div>
                <p className="text-gray-500 dark:text-gray-400 mb-2">Heavy rebar, cement storage & central plant yard.</p>
                <div className="text-[11px] text-gray-400 font-mono">Location: Kality Ring Road, Addis Ababa</div>
              </div>

              <div className="p-4 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/40">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-gray-900 dark:text-white text-sm">Megenagna Terminal Yard</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
                    Site Store
                  </span>
                </div>
                <p className="text-gray-500 dark:text-gray-400 mb-2">Architectural finishes, electrical and MEP storage.</p>
                <div className="text-[11px] text-gray-400 font-mono">Location: Project Site Compound 02</div>
              </div>

              <div className="p-4 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/40">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-gray-900 dark:text-white text-sm">Amigna Concrete Plant</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300">
                    Batching
                  </span>
                </div>
                <p className="text-gray-500 dark:text-gray-400 mb-2">Aggregate stockpiles, sand, admixtures & silos.</p>
                <div className="text-[11px] text-gray-400 font-mono">Location: Arsi Zone, Oromia Region</div>
              </div>

              <div className="p-4 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/40">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-gray-900 dark:text-white text-sm">Addis Central Tool Crib</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                    Equipment
                  </span>
                </div>
                <p className="text-gray-500 dark:text-gray-400 mb-2">High-precision survey total stations, drills & safety PPE.</p>
                <div className="text-[11px] text-gray-400 font-mono">Location: Corporate Head Office Basement</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Statutory Tax & Ethiopian Fiscal Governance */}
      {activeTab === "statutory" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-200 dark:border-slate-800 p-6">
            <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="p-2.5 bg-amber-50 dark:bg-amber-950/60 text-amber-600 rounded-xl">
                <Scale className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-gray-900 dark:text-white">
                  FDRE Statutory & Fiscal Policy Governance Matrix
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Codified tax rates, statutory withholding, pension contributions, and public procurement standards.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 text-xs">
              {/* VAT */}
              <div className="p-4 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/40">
                <div className="flex justify-between items-start mb-2">
                  <span className="font-bold text-sm text-gray-900 dark:text-white">Value Added Tax (VAT)</span>
                  <span className="px-2 py-0.5 rounded font-mono font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                    15.00%
                  </span>
                </div>
                <p className="text-gray-500 dark:text-gray-400 mb-3">
                  Applied to all contractor billing, material purchases, and taxable services under VAT Proclamation No. 285/2002.
                </p>
                <div className="pt-2 border-t border-gray-200 dark:border-slate-700 text-[11px] text-gray-400">
                  Filing Frequency: Monthly by 30th of subsequent Ethiopian month
                </div>
              </div>

              {/* Withholding Tax */}
              <div className="p-4 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/40">
                <div className="flex justify-between items-start mb-2">
                  <span className="font-bold text-sm text-gray-900 dark:text-white">Withholding Tax (WHT)</span>
                  <span className="px-2 py-0.5 rounded font-mono font-bold bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300">
                    2.00%
                  </span>
                </div>
                <p className="text-gray-500 dark:text-gray-400 mb-3">
                  Mandatory withholding on supply of goods and services &gt; ETB 10,000 for TIN-registered vendors (Income Tax Procl. 979/2016 Art. 92). Non-TIN vendors withheld at 30%.
                </p>
                <div className="pt-2 border-t border-gray-200 dark:border-slate-700 text-[11px] text-gray-400">
                  Remittance: Remitted directly to Ministry of Revenues
                </div>
              </div>

              {/* Subcontractor Retention */}
              <div className="p-4 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/40">
                <div className="flex justify-between items-start mb-2">
                  <span className="font-bold text-sm text-gray-900 dark:text-white">Subcontractor Retention</span>
                  <span className="px-2 py-0.5 rounded font-mono font-bold bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300">
                    5.00%
                  </span>
                </div>
                <p className="text-gray-500 dark:text-gray-400 mb-3">
                  Withheld on every interim payment certificate (IPC) for defect liability coverage per FIDIC Red Book Art. 14.3 and MoUDC standard terms.
                </p>
                <div className="pt-2 border-t border-gray-200 dark:border-slate-700 text-[11px] text-gray-400">
                  Release: 50% on Substantial Completion, 50% on Final Acceptance
                </div>
              </div>

              {/* POEPA Pension */}
              <div className="p-4 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/40">
                <div className="flex justify-between items-start mb-2">
                  <span className="font-bold text-sm text-gray-900 dark:text-white">POEPA Pension Fund</span>
                  <span className="px-2 py-0.5 rounded font-mono font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                    18.00% Total
                  </span>
                </div>
                <p className="text-gray-500 dark:text-gray-400 mb-3">
                  Private Organizations Employees Pension: 7% deducted from employee gross salary, 11% contributed by employer under Proclamation No. 1268/2022.
                </p>
                <div className="pt-2 border-t border-gray-200 dark:border-slate-700 text-[11px] text-gray-400">
                  Admin: POEPA Dedicated Agency Account
                </div>
              </div>

              {/* Corporate Profit Tax */}
              <div className="p-4 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/40">
                <div className="flex justify-between items-start mb-2">
                  <span className="font-bold text-sm text-gray-900 dark:text-white">Corporate Profit Tax</span>
                  <span className="px-2 py-0.5 rounded font-mono font-bold bg-purple-100 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300">
                    30.00%
                  </span>
                </div>
                <p className="text-gray-500 dark:text-gray-400 mb-3">
                  Annual profit tax levied on net taxable corporate earnings under Federal Income Tax Proclamation No. 979/2016 for Category &apos;A&apos; taxpayers.
                </p>
                <div className="pt-2 border-t border-gray-200 dark:border-slate-700 text-[11px] text-gray-400">
                  Annual Declaration: Tikimt 30 (4 months post FY close)
                </div>
              </div>

              {/* 3-Way Match Verification */}
              <div className="p-4 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/40">
                <div className="flex justify-between items-start mb-2">
                  <span className="font-bold text-sm text-gray-900 dark:text-white">Commercial 3-Way Match</span>
                  <span className="px-2 py-0.5 rounded font-mono font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300">
                    Enforced
                  </span>
                </div>
                <p className="text-gray-500 dark:text-gray-400 mb-3">
                  Under Ethiopian Commercial Code Art. 2270, every supplier disbursement requires matching LPO + Model 19 (Goods Receiving Note) + Commercial Invoice.
                </p>
                <div className="pt-2 border-t border-gray-200 dark:border-slate-700 text-[11px] text-gray-400">
                  Audit: Zero tolerance on unmatched disbursements
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: System Security, RBAC & Access Control */}
      {activeTab === "security" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-200 dark:border-slate-800 p-6">
              <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800 mb-5">
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                    <Shield className="w-5 h-5 text-blue-600" />
                    Role-Based Access Control (RBAC) Architecture
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    Granular permission matrices govern all 17 functional modules.
                  </p>
                </div>
                <Link
                  href="/settings/roles/new"
                  className="px-3 py-1.5 text-xs font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                >
                  + Add Role
                </Link>
              </div>

              <div className="space-y-4 text-xs">
                <div className="p-3.5 rounded-lg border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/50 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-red-100 dark:bg-red-950 text-red-600 font-bold">
                      ADMIN
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-900 dark:text-white text-sm">
                        System Administrator
                      </h4>
                      <p className="text-gray-500 dark:text-gray-400">
                        Full access to all modules, financial approvals, settings, and database integrity commands.
                      </p>
                    </div>
                  </div>
                  <span className="font-mono font-semibold text-gray-700 dark:text-gray-300">Root Access</span>
                </div>

                <div className="p-3.5 rounded-lg border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/50 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-950 text-blue-600 font-bold">
                      PM
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-900 dark:text-white text-sm">
                        Project Manager
                      </h4>
                      <p className="text-gray-500 dark:text-gray-400">
                        Site progress, task management, subcontractor valuations, and material requisitions.
                      </p>
                    </div>
                  </div>
                  <span className="font-mono font-semibold text-gray-700 dark:text-gray-300">Project Scoped</span>
                </div>

                <div className="p-3.5 rounded-lg border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/50 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-600 font-bold">
                      FIN
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-900 dark:text-white text-sm">
                        Finance Officer
                      </h4>
                      <p className="text-gray-500 dark:text-gray-400">
                        General ledger postings, 3-way matching, payroll processing, and statutory tax reporting.
                      </p>
                    </div>
                  </div>
                  <span className="font-mono font-semibold text-gray-700 dark:text-gray-300">Treasury Scoped</span>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-gray-100 dark:border-slate-800 flex justify-end">
                <Link
                  href="/settings/roles"
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 flex items-center gap-1"
                >
                  Open Interactive Permission Matrix <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Security Enforcement Policies */}
            <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-200 dark:border-slate-800 p-6 flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-4">
                  <Lock className="w-4 h-4 text-emerald-600" />
                  Security Protocols
                </h3>

                <div className="space-y-3.5 text-xs">
                  <div className="p-3 bg-gray-50 dark:bg-slate-800/50 rounded-lg">
                    <span className="font-bold text-gray-900 dark:text-white block mb-0.5">
                      Bcrypt Hash Rounds
                    </span>
                    <p className="text-gray-500 dark:text-gray-400">
                      Standard salt round: 10 rounds with cryptographic key stretching.
                    </p>
                  </div>

                  <div className="p-3 bg-gray-50 dark:bg-slate-800/50 rounded-lg">
                    <span className="font-bold text-gray-900 dark:text-white block mb-0.5">
                      Session Tokens
                    </span>
                    <p className="text-gray-500 dark:text-gray-400">
                      NextAuth JWT with encrypted cookies and automatic idle timeout.
                    </p>
                  </div>

                  <div className="p-3 bg-gray-50 dark:bg-slate-800/50 rounded-lg">
                    <span className="font-bold text-gray-900 dark:text-white block mb-0.5">
                      Database Connection Pool
                    </span>
                    <p className="text-gray-500 dark:text-gray-400">
                      Prisma singleton client with connection pooling and query timeout safeguards.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-gray-100 dark:border-slate-800">
                <Link
                  href="/hr/users/new"
                  className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 text-xs font-semibold bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-800 dark:text-gray-200 rounded-lg transition"
                >
                  <Users className="w-4 h-4 text-blue-600" />
                  Provision New System User
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: System Telemetry & Live Diagnostics */}
      {activeTab === "telemetry" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-200 dark:border-slate-800 p-6">
              <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-4">
                <Layers className="w-5 h-5 text-blue-600" />
                Live Enterprise Entity Counts & Telemetry
              </h3>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                <div className="p-3.5 bg-gray-50 dark:bg-slate-800/50 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-gray-500 dark:text-gray-400 block mb-1">Total Projects</span>
                  <span className="text-xl font-bold text-gray-900 dark:text-white">{metrics.projectCount}</span>
                  <div className="text-[11px] text-emerald-600 mt-1 font-semibold">{metrics.activeProjectCount} active construction sites</div>
                </div>

                <div className="p-3.5 bg-gray-50 dark:bg-slate-800/50 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-gray-500 dark:text-gray-400 block mb-1">Active Staff / Headcount</span>
                  <span className="text-xl font-bold text-gray-900 dark:text-white">{metrics.employeeCount}</span>
                  <div className="text-[11px] text-blue-600 mt-1 font-semibold">100% POEPA registered</div>
                </div>

                <div className="p-3.5 bg-gray-50 dark:bg-slate-800/50 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-gray-500 dark:text-gray-400 block mb-1">Purchase Orders</span>
                  <span className="text-xl font-bold text-gray-900 dark:text-white">{metrics.poCount}</span>
                  <div className="text-[11px] text-indigo-600 mt-1 font-semibold">LPO Procurement Ledger</div>
                </div>

                <div className="p-3.5 bg-gray-50 dark:bg-slate-800/50 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-gray-500 dark:text-gray-400 block mb-1">Registered Subcontractors</span>
                  <span className="text-xl font-bold text-gray-900 dark:text-white">{metrics.subcontractorCount}</span>
                  <div className="text-[11px] text-amber-600 mt-1 font-semibold">5% Retention applied</div>
                </div>

                <div className="p-3.5 bg-gray-50 dark:bg-slate-800/50 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-gray-500 dark:text-gray-400 block mb-1">Payment Certificates (IPC)</span>
                  <span className="text-xl font-bold text-gray-900 dark:text-white">{metrics.certCount}</span>
                  <div className="text-[11px] text-purple-600 mt-1 font-semibold">FIDIC Interim Valuations</div>
                </div>

                <div className="p-3.5 bg-gray-50 dark:bg-slate-800/50 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-gray-500 dark:text-gray-400 block mb-1">Cataloged Documents</span>
                  <span className="text-xl font-bold text-gray-900 dark:text-white">{metrics.docCount}</span>
                  <div className="text-[11px] text-emerald-600 mt-1 font-semibold">Secure Digital Vault</div>
                </div>
              </div>
            </div>

            {/* Diagnostic Control & Database Health */}
            <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-200 dark:border-slate-800 p-6 flex flex-col justify-between">
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-4">
                  <Activity className="w-5 h-5 text-emerald-600" />
                  Live Engine Integrity
                </h3>

                <div className="space-y-3 text-xs mb-5">
                  <div className="flex justify-between py-1.5 border-b border-gray-100 dark:border-slate-800">
                    <span className="text-gray-500 dark:text-gray-400">Database Engine</span>
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      {metrics.dbHealth?.engineLabel || "Microsoft SQL Server"} ({metrics.dbHealth?.latencyMs ?? 0}ms)
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-gray-100 dark:border-slate-800">
                    <span className="text-gray-500 dark:text-gray-400">Connection Endpoint</span>
                    <span className="font-mono text-gray-900 dark:text-white">
                      {metrics.dbHealth?.endpoint || "localhost:1433"}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-gray-100 dark:border-slate-800">
                    <span className="text-gray-500 dark:text-gray-400">Database Schema</span>
                    <span className="font-mono text-gray-900 dark:text-white">
                      {metrics.dbHealth?.schemaName || "dbo"} ({metrics.dbHealth?.databaseName || "tnt_erp"})
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-gray-100 dark:border-slate-800">
                    <span className="text-gray-500 dark:text-gray-400">App Router Runtime</span>
                    <span className="font-semibold text-blue-600 dark:text-blue-400">Next.js 16 (Turbopack)</span>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span className="text-gray-500 dark:text-gray-400">Audit Events Total</span>
                    <span className="font-bold text-gray-900 dark:text-white">{metrics.totalAuditCount}</span>
                  </div>
                </div>
              </div>

              <DiagnosticButton />
            </div>
          </div>

          <DatabaseExportPanel />
        </div>
      )}

      {/* Tab 5: Immutable Audit Event Stream */}
      {activeTab === "audit" && (
        <div className="space-y-4">
          {/* Audit Search and Filters */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex-1 relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search audit actions, operators, entities, or JSON payload keys..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={entityFilter}
                onChange={(e) => setEntityFilter(e.target.value)}
                className="text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white px-2.5 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                {distinctEntities.map((ent) => (
                  <option key={ent} value={ent}>
                    {ent === "ALL" ? "All Entities" : ent}
                  </option>
                ))}
              </select>

              <select
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value)}
                className="text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white px-2.5 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                {distinctActions.map((act) => (
                  <option key={act} value={act}>
                    {act === "ALL" ? "All Action Types" : act}
                  </option>
                ))}
              </select>

              <button
                onClick={handleExportCSV}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                Export CSV
              </button>
            </div>
          </div>

          {/* Audit Event List */}
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-200 dark:border-slate-800 overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-600" />
                Live Event Stream ({filteredAuditLogs.length} Events)
              </h3>
              <Link
                href="/settings/audit-logs"
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 flex items-center gap-1"
              >
                Full Audit Center <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="divide-y divide-gray-100 dark:divide-slate-800 max-h-[600px] overflow-y-auto">
              {filteredAuditLogs.length === 0 ? (
                <div className="p-8 text-center text-xs text-gray-500 dark:text-gray-400">
                  No matching audit trail events found.
                </div>
              ) : (
                filteredAuditLogs.map((log) => {
                  const isDiagnostic = log.action === "SYSTEM_DIAGNOSTIC";
                  const isCreate = log.action.includes("CREATE");
                  const isUpdate =
                    log.action.includes("UPDATE") ||
                    log.action.includes("APPROVE");
                  const isDelete = log.action.includes("DELETE");

                  let badgeColor =
                    "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300";
                  if (isDiagnostic)
                    badgeColor =
                      "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300";
                  else if (isCreate)
                    badgeColor =
                      "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300";
                  else if (isUpdate)
                    badgeColor =
                      "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300";
                  else if (isDelete)
                    badgeColor =
                      "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300";

                  return (
                    <div
                      key={log.id}
                      className="p-4 hover:bg-gray-50 dark:hover:bg-slate-800/50 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span
                          className={`mt-0.5 px-2 py-1 rounded font-mono font-bold text-[11px] shrink-0 ${badgeColor}`}
                        >
                          {log.action}
                        </span>
                        <div className="min-w-0">
                          <p className="text-gray-900 dark:text-white font-medium">
                            <span className="font-semibold text-blue-600 dark:text-blue-400 mr-1.5">
                              @{log.userName}
                            </span>
                            performed mutation on{" "}
                            <span className="font-bold underline decoration-dotted decoration-gray-400">
                              {log.entity}
                            </span>
                            {log.entityId && (
                              <span className="font-mono text-gray-400 ml-1">
                                [{log.entityId.slice(0, 8)}]
                              </span>
                            )}
                          </p>
                          {log.changes && (
                            <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-slate-850 p-1.5 rounded max-w-2xl truncate">
                              {typeof log.changes === "string"
                                ? log.changes
                                : JSON.stringify(log.changes)}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="shrink-0 text-right sm:text-right text-[11px] text-gray-400 font-mono">
                        {new Date(log.timestamp).toLocaleString("en-US", {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 6: Letterhead & Print Template Studio */}
      {activeTab === "printTemplate" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Form: Administration & Configuration (6 cols) */}
          <div className="lg:col-span-6 bg-white dark:bg-slate-900 p-6 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm space-y-6 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-slate-800">
              <div>
                <h3 className="font-bold text-sm text-gray-900 dark:text-white flex items-center gap-2">
                  <Printer className="w-4 h-4 text-blue-600" />
                  Corporate Master &amp; Print Template Studio
                </h3>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  Configure corporate profile, official letterhead headers/footers, and statutory tax parameters.
                </p>
              </div>
              <span className="text-[11px] font-bold text-blue-600 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded">
                Admin Console
              </span>
            </div>

            {saveSuccessMsg && (
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 rounded-lg font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{saveSuccessMsg}</span>
              </div>
            )}

            {uploadError && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-800 rounded-lg font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600" />
                <span>{uploadError}</span>
              </div>
            )}

            <form onSubmit={handleSaveSettings} className="space-y-5">
              {/* Primary Company Logo & Official Corporate Emblem Studio */}
              <div className="p-5 rounded-2xl bg-gradient-to-r from-blue-50/80 via-indigo-50/50 to-slate-50 dark:from-slate-800/90 dark:via-blue-950/30 dark:to-slate-800/80 border-2 border-blue-300 dark:border-blue-800 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-blue-200 dark:border-slate-700 pb-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-blue-600 text-white rounded-xl shadow-md">
                      <Sparkles className="w-5 h-5 text-amber-300" />
                    </div>
                    <div>
                      <h4 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                        Official Company Logo &amp; Corporate Seal (Changeable by Admin)
                      </h4>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        Dynamically reflected across all print forms, ISO 9001:2015 certificates, report exports, navigation headers, and vouchers.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      Live System Broadcast Active
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                  {/* Left: Active Logo Display & Preview across 3 scales with Drag & Drop */}
                  <div
                    onDragOver={(e) => handleDragOver(e, "logo")}
                    onDragLeave={handleDragLeave}
                    onDrop={(e) => handleDrop(e, "logo")}
                    className={`md:col-span-7 bg-white dark:bg-slate-900 p-4 rounded-xl border transition-all ${
                      dragOverTarget === "logo"
                        ? "border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/40 ring-2 ring-emerald-400"
                        : "border-slate-200 dark:border-slate-700 shadow-xs"
                    } space-y-3`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                        Multi-Scale Context Preview (Real-Time Render)
                      </span>
                      <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-100/70 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-300 dark:border-emerald-800">
                        ⚡ Drop any image or PDF here
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-around gap-4 p-3 bg-slate-50 dark:bg-slate-950 rounded-lg border border-dashed border-slate-300 dark:border-slate-800">
                      {/* Scale 1: Navigation Bar */}
                      <div className="flex flex-col items-center gap-1.5">
                        <div className="p-2 bg-slate-900 rounded-lg shadow-sm">
                          <CompanyLogo size={32} src={formSettings.logoUrl || undefined} showRing />
                        </div>
                        <span className="text-[10px] font-bold text-slate-600 dark:text-slate-400">Sidebar (32px)</span>
                      </div>

                      {/* Scale 2: ISO Document Header */}
                      <div className="flex flex-col items-center gap-1.5">
                        <div className="p-2 bg-white rounded-lg border border-slate-300 shadow-sm">
                          <CompanyLogo size={52} src={formSettings.logoUrl || undefined} />
                        </div>
                        <span className="text-[10px] font-bold text-slate-600 dark:text-slate-400">ISO Header (52px)</span>
                      </div>

                      {/* Scale 3: Official Seal & Print Sheet */}
                      <div className="flex flex-col items-center gap-1.5">
                        <div className="p-2.5 bg-white rounded-xl border-2 border-indigo-200 dark:border-indigo-900 shadow-md">
                          <CompanyLogo size={72} src={formSettings.logoUrl || undefined} />
                        </div>
                        <span className="text-[10px] font-bold text-indigo-700 dark:text-indigo-400">Official Seal (72px)</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono">
                      <span className="truncate max-w-[280px]">Active URI: {formSettings.logoUrl || "/images/company/aga-logo.png"}</span>
                      <span className="text-emerald-600 font-semibold font-sans">Synced in DB</span>
                    </div>
                  </div>

                  {/* Right: Upload & Actions */}
                  <div className="md:col-span-5 flex flex-col justify-between space-y-3">
                    <div className="p-3 bg-blue-50/60 dark:bg-blue-950/40 rounded-xl border border-blue-200 dark:border-blue-900 text-xs text-blue-900 dark:text-blue-200 space-y-1.5">
                      <p className="font-bold flex items-center gap-1.5">
                        <Award className="w-4 h-4 text-blue-600" />
                        Universal Format Support &amp; Simple Upload:
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                        Upload in 1-click without mandatory cropping. Supports all formats: PNG, JPG, SVG, WebP, PDF (auto 300-DPI rasterization), TIFF, BMP, and GIF.
                      </p>
                      <div className="flex flex-wrap items-center gap-1 pt-1">
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                          PNG
                        </span>
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300">
                          JPG
                        </span>
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300">
                          SVG
                        </span>
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300">
                          WEBP
                        </span>
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300">
                          PDF
                        </span>
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300">
                          TIFF/BMP
                        </span>
                      </div>
                    </div>

                    {/* Action Buttons: Simple Upload + Upload & Crop + Re-Crop + Reset */}
                    <div className="grid grid-cols-2 gap-2">
                      {/* Simple 1-Click Direct Upload */}
                      <label className="inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl cursor-pointer shadow-md transition-all active:scale-98">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploadingTarget === "logo" ? "Uploading..." : "⚡ Simple Upload"}</span>
                        <input
                          type="file"
                          accept={ALL_SUPPORTED_FORMATS}
                          className="hidden"
                          onChange={(e) => handleDirectSimpleUpload(e, "logo")}
                          disabled={uploadingTarget !== null}
                        />
                      </label>

                      {/* Interactive Crop & Upload */}
                      <label className="inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl cursor-pointer shadow-sm transition-all active:scale-98" title="Upload and crop framing in studio">
                        <Crop className="w-3.5 h-3.5" />
                        <span>Crop &amp; Upload</span>
                        <input
                          type="file"
                          accept={CROP_SUPPORTED_FORMATS}
                          className="hidden"
                          onChange={(e) => handleInitiateUpload(e, "logo")}
                          disabled={uploadingTarget !== null}
                        />
                      </label>

                      {/* Re-Crop Active */}
                      <button
                        type="button"
                        onClick={() => handleOpenCropperForExisting("logo")}
                        disabled={uploadingTarget !== null}
                        className="inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
                        title="Re-crop and adjust active logo in photo cropper studio"
                      >
                        <Crop className="w-3.5 h-3.5 text-indigo-600" />
                        <span>Re-Crop</span>
                      </button>

                      {/* Reset to Default */}
                      <button
                        type="button"
                        onClick={handleResetLogo}
                        disabled={uploadingTarget !== null}
                        className="inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-600 text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
                        title="Reset to official corporate logo"
                      >
                        <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                        <span>Reset Logo</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 0: Letterhead Graphic Banners & Stationery Upload */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-blue-200 dark:border-blue-900/60 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-200 dark:border-slate-700 pb-2.5">
                  <div>
                    <h4 className="font-bold text-gray-900 dark:text-white uppercase tracking-wider text-[11px] flex items-center gap-1.5 text-blue-700 dark:text-blue-400">
                      <ImageIcon className="w-4 h-4" />
                      Official Letterhead Header &amp; Footer Graphic Studio
                    </h4>
                    <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5">
                      Upload corporate header banner, fluid footer wave ribbon, or complete stationery. All formats supported (.png, .jpg, .svg, .webp, .pdf, .bmp, .tiff).
                    </p>
                  </div>
                  {/* Letterhead Presentation Mode Selector & Format Tags */}
                  <div className="flex items-center gap-2">
                    <label className="text-[10px] font-bold text-gray-600 dark:text-gray-300">Style:</label>
                    <select
                      value={formSettings.letterheadStyle || "GRAPHIC_BANNER"}
                      onChange={(e) =>
                        setFormSettings({ ...formSettings, letterheadStyle: e.target.value })
                      }
                      className="px-2.5 py-1 text-[11px] font-bold rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs"
                    >
                      <option value="GRAPHIC_BANNER">Graphic Banners (Official Images)</option>
                      <option value="FULL_STATIONERY">Full Stationery Background</option>
                      <option value="DIGITAL_VECTOR">Digital SVG &amp; CSS Letterhead</option>
                    </select>
                  </div>
                </div>

                {/* 3 Interactive Upload Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* 1. Header Banner */}
                  <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-gray-200 dark:border-slate-700 flex flex-col justify-between space-y-2">
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-bold text-gray-900 dark:text-white text-[11px]">1. Header Banner</span>
                        <span className="text-[9px] text-emerald-600 font-mono font-bold">Active</span>
                      </div>
                      <div
                        onDragOver={(e) => handleDragOver(e, "header")}
                        onDragLeave={handleDragLeave}
                        onDrop={(e) => handleDrop(e, "header")}
                        className={`h-16 bg-gray-50 dark:bg-slate-800 rounded border-2 border-dashed flex items-center justify-center overflow-hidden p-1 transition-all ${
                          dragOverTarget === "header"
                            ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 ring-1 ring-emerald-400"
                            : "border-gray-300 dark:border-slate-700"
                        }`}
                        title="Drag & drop banner here for instant simple upload"
                      >
                        {formSettings.headerImageUrl ? (
                          <img
                            src={formSettings.headerImageUrl}
                            alt="Header Preview"
                            className="max-h-full max-w-full object-contain"
                          />
                        ) : (
                          <span className="text-[10px] text-gray-400">No Image</span>
                        )}
                      </div>
                      <p className="text-[10px] text-gray-500 mt-1.5 leading-snug">
                        Top banner with corporate logo, Amharic/English titles &amp; accent dividing stripe.
                      </p>
                    </div>

                    <div className="flex items-center justify-between text-[9px] text-slate-500 pt-1">
                      <span className="font-semibold text-blue-600 dark:text-blue-400">6:1 / 8:1 Ultra-Wide (1200×200)</span>
                    </div>

                    <div className="flex gap-1.5">
                      {/* Simple 1-Click Upload */}
                      <label className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold rounded-lg cursor-pointer transition shadow-xs">
                        <Upload className="w-3 h-3" />
                        <span>{uploadingTarget === "header" ? "Uploading..." : "⚡ Simple"}</span>
                        <input
                          type="file"
                          accept={ALL_SUPPORTED_FORMATS}
                          className="hidden"
                          onChange={(e) => handleDirectSimpleUpload(e, "header")}
                          disabled={uploadingTarget !== null}
                        />
                      </label>

                      {/* Interactive Crop */}
                      <label className="inline-flex items-center justify-center gap-1 py-1.5 px-2 bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold rounded-lg cursor-pointer transition shadow-xs" title="Upload and crop framing in studio">
                        <Crop className="w-3 h-3" />
                        <span>Crop</span>
                        <input
                          type="file"
                          accept={CROP_SUPPORTED_FORMATS}
                          className="hidden"
                          onChange={(e) => handleInitiateUpload(e, "header")}
                          disabled={uploadingTarget !== null}
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() => handleOpenCropperForExisting("header")}
                        disabled={uploadingTarget !== null}
                        className="inline-flex items-center justify-center px-2 py-1.5 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 text-[10px] font-bold rounded-lg border border-blue-200 dark:border-blue-800 transition shadow-xs cursor-pointer"
                        title="Re-Crop Current Active Header"
                      >
                        <Crop className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* 2. Footer Banner */}
                  <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-gray-200 dark:border-slate-700 flex flex-col justify-between space-y-2">
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-bold text-gray-900 dark:text-white text-[11px]">2. Footer Wave Ribbon</span>
                        <span className="text-[9px] text-emerald-600 font-mono font-bold">Active</span>
                      </div>
                      <div
                        onDragOver={(e) => handleDragOver(e, "footer")}
                        onDragLeave={handleDragLeave}
                        onDrop={(e) => handleDrop(e, "footer")}
                        className={`h-16 bg-gray-50 dark:bg-slate-800 rounded border-2 border-dashed flex items-center justify-center overflow-hidden p-1 transition-all ${
                          dragOverTarget === "footer"
                            ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 ring-1 ring-emerald-400"
                            : "border-gray-300 dark:border-slate-700"
                        }`}
                        title="Drag & drop footer ribbon here for instant simple upload"
                      >
                        {formSettings.footerImageUrl ? (
                          <img
                            src={formSettings.footerImageUrl}
                            alt="Footer Preview"
                            className="max-h-full max-w-full object-contain"
                          />
                        ) : (
                          <span className="text-[10px] text-gray-400">No Image</span>
                        )}
                      </div>
                      <p className="text-[10px] text-gray-500 mt-1.5 leading-snug">
                        Bottom fluid red &amp; blue wave ribbon with ISO scopes and contacts.
                      </p>
                    </div>

                    <div className="flex items-center justify-between text-[9px] text-slate-500 pt-1">
                      <span className="font-semibold text-blue-600 dark:text-blue-400">8:1 / 10:1 Ribbon (1600×200)</span>
                    </div>

                    <div className="flex gap-1.5">
                      {/* Simple 1-Click Upload */}
                      <label className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold rounded-lg cursor-pointer transition shadow-xs">
                        <Upload className="w-3 h-3" />
                        <span>{uploadingTarget === "footer" ? "Uploading..." : "⚡ Simple"}</span>
                        <input
                          type="file"
                          accept={ALL_SUPPORTED_FORMATS}
                          className="hidden"
                          onChange={(e) => handleDirectSimpleUpload(e, "footer")}
                          disabled={uploadingTarget !== null}
                        />
                      </label>

                      {/* Interactive Crop */}
                      <label className="inline-flex items-center justify-center gap-1 py-1.5 px-2 bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold rounded-lg cursor-pointer transition shadow-xs" title="Upload and crop framing in studio">
                        <Crop className="w-3 h-3" />
                        <span>Crop</span>
                        <input
                          type="file"
                          accept={CROP_SUPPORTED_FORMATS}
                          className="hidden"
                          onChange={(e) => handleInitiateUpload(e, "footer")}
                          disabled={uploadingTarget !== null}
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() => handleOpenCropperForExisting("footer")}
                        disabled={uploadingTarget !== null}
                        className="inline-flex items-center justify-center px-2 py-1.5 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 text-[10px] font-bold rounded-lg border border-blue-200 dark:border-blue-800 transition shadow-xs cursor-pointer"
                        title="Re-Crop Current Active Footer Ribbon"
                      >
                        <Crop className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* 3. Full Letterhead Stationery */}
                  <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-gray-200 dark:border-slate-700 flex flex-col justify-between space-y-2">
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-bold text-gray-900 dark:text-white text-[11px]">3. Full Stationery</span>
                        <span className="text-[9px] text-indigo-600 font-mono font-bold">Auto-Crop</span>
                      </div>
                      <div
                        onDragOver={(e) => handleDragOver(e, "full")}
                        onDragLeave={handleDragLeave}
                        onDrop={(e) => handleDrop(e, "full")}
                        className={`h-16 bg-gray-50 dark:bg-slate-800 rounded border-2 border-dashed flex items-center justify-center overflow-hidden p-1 transition-all ${
                          dragOverTarget === "full"
                            ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40 ring-1 ring-indigo-400"
                            : "border-gray-300 dark:border-slate-700"
                        }`}
                        title="Drag & drop full letterhead stationery (PDF or image) here"
                      >
                        {formSettings.fullLetterheadUrl ? (
                          <img
                            src={formSettings.fullLetterheadUrl}
                            alt="Full Stationery"
                            className="max-h-full max-w-full object-contain"
                          />
                        ) : (
                          <span className="text-[10px] text-gray-400">No Image</span>
                        )}
                      </div>
                      <p className="text-[10px] text-gray-500 mt-1.5 leading-snug">
                        Complete A4 paper template (PDF or image). Auto-extracts header &amp; footer.
                      </p>
                    </div>

                    <div className="flex items-center justify-between text-[9px] text-slate-500 pt-1">
                      <span className="font-semibold text-indigo-600 dark:text-indigo-400">A4 Portrait (1:1.414)</span>
                    </div>

                    <div className="flex gap-1.5">
                      {/* Simple 1-Click Upload */}
                      <label className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold rounded-lg cursor-pointer transition shadow-xs">
                        <Upload className="w-3 h-3" />
                        <span>{uploadingTarget === "full" ? "Extracting..." : "⚡ Simple"}</span>
                        <input
                          type="file"
                          accept={ALL_SUPPORTED_FORMATS}
                          className="hidden"
                          onChange={(e) => handleDirectSimpleUpload(e, "full")}
                          disabled={uploadingTarget !== null}
                        />
                      </label>

                      {/* Interactive Crop */}
                      <label className="inline-flex items-center justify-center gap-1 py-1.5 px-2 bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold rounded-lg cursor-pointer transition shadow-xs" title="Upload and crop framing in studio">
                        <Crop className="w-3 h-3" />
                        <span>Crop</span>
                        <input
                          type="file"
                          accept={CROP_SUPPORTED_FORMATS}
                          className="hidden"
                          onChange={(e) => handleInitiateUpload(e, "full")}
                          disabled={uploadingTarget !== null}
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() => handleOpenCropperForExisting("full")}
                        disabled={uploadingTarget !== null}
                        className="inline-flex items-center justify-center px-2 py-1.5 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold rounded-lg border border-indigo-200 dark:border-indigo-800 transition shadow-xs cursor-pointer"
                        title="Re-Crop Full Stationery"
                      >
                        <Crop className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* 1. Corporate Identity */}
              <div className="space-y-3">
                <h4 className="font-bold text-gray-900 dark:text-white uppercase tracking-wider text-[11px] border-b pb-1 border-gray-100 dark:border-slate-800">
                  1. Corporate Identity &amp; Licensing
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                      Company Name (English)
                    </label>
                    <input
                      type="text"
                      value={formSettings.companyNameEn}
                      onChange={(e) =>
                        setFormSettings({
                          ...formSettings,
                          companyNameEn: e.target.value,
                        })
                      }
                      className="w-full px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                      Company Name (Amharic)
                    </label>
                    <input
                      type="text"
                      value={formSettings.companyNameAm}
                      onChange={(e) =>
                        setFormSettings({
                          ...formSettings,
                          companyNameAm: e.target.value,
                        })
                      }
                      className="w-full px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-bold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                      Contractor Grade
                    </label>
                    <input
                      type="text"
                      value={formSettings.grade}
                      onChange={(e) =>
                        setFormSettings({ ...formSettings, grade: e.target.value })
                      }
                      className="w-full px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                      TIN Number
                    </label>
                    <input
                      type="text"
                      value={formSettings.tinNumber}
                      onChange={(e) =>
                        setFormSettings({
                          ...formSettings,
                          tinNumber: e.target.value,
                        })
                      }
                      className="w-full px-3 py-1.5 font-mono rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                      VAT Registration No.
                    </label>
                    <input
                      type="text"
                      value={formSettings.vatNumber}
                      onChange={(e) =>
                        setFormSettings({
                          ...formSettings,
                          vatNumber: e.target.value,
                        })
                      }
                      className="w-full px-3 py-1.5 font-mono rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              {/* 2. Official Contact Information */}
              <div className="space-y-3">
                <h4 className="font-bold text-gray-900 dark:text-white uppercase tracking-wider text-[11px] border-b pb-1 border-gray-100 dark:border-slate-800">
                  2. Official Contact Information &amp; Footer
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                      Telephone Numbers
                    </label>
                    <input
                      type="text"
                      value={formSettings.phone}
                      onChange={(e) =>
                        setFormSettings({ ...formSettings, phone: e.target.value })
                      }
                      className="w-full px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                      Fax Number
                    </label>
                    <input
                      type="text"
                      value={formSettings.fax}
                      onChange={(e) =>
                        setFormSettings({ ...formSettings, fax: e.target.value })
                      }
                      className="w-full px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                      P.O. Box
                    </label>
                    <input
                      type="text"
                      value={formSettings.poBox}
                      onChange={(e) =>
                        setFormSettings({ ...formSettings, poBox: e.target.value })
                      }
                      className="w-full px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                      Email
                    </label>
                    <input
                      type="email"
                      value={formSettings.email}
                      onChange={(e) =>
                        setFormSettings({ ...formSettings, email: e.target.value })
                      }
                      className="w-full px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                      Ref Prefix
                    </label>
                    <input
                      type="text"
                      value={formSettings.refPrefix}
                      onChange={(e) =>
                        setFormSettings({
                          ...formSettings,
                          refPrefix: e.target.value,
                        })
                      }
                      className="w-full px-3 py-1.5 font-mono rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                    Corporate Motto (Footer Banner)
                  </label>
                  <input
                    type="text"
                    value={formSettings.mottoEn}
                    onChange={(e) =>
                      setFormSettings({ ...formSettings, mottoEn: e.target.value })
                    }
                    className="w-full px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-semibold"
                  />
                </div>
              </div>

              {/* 3. Statutory Fiscal Tax & Pension Rates */}
              <div className="space-y-3">
                <h4 className="font-bold text-gray-900 dark:text-white uppercase tracking-wider text-[11px] border-b pb-1 border-gray-100 dark:border-slate-800">
                  3. Statutory Tax &amp; Pension Rates
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                      VAT Rate (%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={formSettings.vatRate}
                      onChange={(e) =>
                        setFormSettings({
                          ...formSettings,
                          vatRate: parseFloat(e.target.value) || 0,
                        })
                      }
                      className="w-full px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                      WHT Rate (%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={formSettings.whtRate}
                      onChange={(e) =>
                        setFormSettings({
                          ...formSettings,
                          whtRate: parseFloat(e.target.value) || 0,
                        })
                      }
                      className="w-full px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                      Employee Pension (%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={formSettings.pensionEmpRate}
                      onChange={(e) =>
                        setFormSettings({
                          ...formSettings,
                          pensionEmpRate: parseFloat(e.target.value) || 0,
                        })
                      }
                      className="w-full px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                      Employer Pension (%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={formSettings.pensionOrgRate}
                      onChange={(e) =>
                        setFormSettings({
                          ...formSettings,
                          pensionOrgRate: parseFloat(e.target.value) || 0,
                        })
                      }
                      className="w-full px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              {/* 4. Authorized Signatories */}
              <div className="space-y-3">
                <h4 className="font-bold text-gray-900 dark:text-white uppercase tracking-wider text-[11px] border-b pb-1 border-gray-100 dark:border-slate-800">
                  4. Authorized Company Signatories
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                      Default Signatory Name
                    </label>
                    <input
                      type="text"
                      value={formSettings.defaultSignatoryName}
                      onChange={(e) =>
                        setFormSettings({
                          ...formSettings,
                          defaultSignatoryName: e.target.value,
                        })
                      }
                      className="w-full px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                      Default Signatory Title
                    </label>
                    <input
                      type="text"
                      value={formSettings.defaultSignatoryTitle}
                      onChange={(e) =>
                        setFormSettings({
                          ...formSettings,
                          defaultSignatoryTitle: e.target.value,
                        })
                      }
                      className="w-full px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                      HR Director Signatory Name
                    </label>
                    <input
                      type="text"
                      value={formSettings.hrSignatoryName}
                      onChange={(e) =>
                        setFormSettings({
                          ...formSettings,
                          hrSignatoryName: e.target.value,
                        })
                      }
                      className="w-full px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                      HR Director Signatory Title
                    </label>
                    <input
                      type="text"
                      value={formSettings.hrSignatoryTitle}
                      onChange={(e) =>
                        setFormSettings({
                          ...formSettings,
                          hrSignatoryTitle: e.target.value,
                        })
                      }
                      className="w-full px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              {/* 5. Print Template Visual Controls */}
              <div className="space-y-3">
                <h4 className="font-bold text-gray-900 dark:text-white uppercase tracking-wider text-[11px] border-b pb-1 border-gray-100 dark:border-slate-800">
                  5. Configurable Print Template Features
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="flex items-center gap-2 p-2.5 rounded-lg bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formSettings.showIsoBadges}
                      onChange={(e) =>
                        setFormSettings({
                          ...formSettings,
                          showIsoBadges: e.target.checked,
                        })
                      }
                      className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4"
                    />
                    <span className="font-medium text-gray-800 dark:text-gray-200">
                      Show IQNet / ISO 9001:2015 Emblem
                    </span>
                  </label>

                  <label className="flex items-center gap-2 p-2.5 rounded-lg bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formSettings.showAmharicHeader}
                      onChange={(e) =>
                        setFormSettings({
                          ...formSettings,
                          showAmharicHeader: e.target.checked,
                        })
                      }
                      className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4"
                    />
                    <span className="font-medium text-gray-800 dark:text-gray-200">
                      Show Amharic Corporate Header
                    </span>
                  </label>

                  <label className="flex items-center gap-2 p-2.5 rounded-lg bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formSettings.showFooterSwoosh}
                      onChange={(e) =>
                        setFormSettings({
                          ...formSettings,
                          showFooterSwoosh: e.target.checked,
                        })
                      }
                      className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4"
                    />
                    <span className="font-medium text-gray-800 dark:text-gray-200">
                      Show Corporate Fluid Footer Wave Ribbon
                    </span>
                  </label>

                  <label className="flex items-center gap-2 p-2.5 rounded-lg bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formSettings.showWatermark}
                      onChange={(e) =>
                        setFormSettings({
                          ...formSettings,
                          showWatermark: e.target.checked,
                        })
                      }
                      className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4"
                    />
                    <span className="font-medium text-gray-800 dark:text-gray-200">
                      Show Document Watermark
                    </span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div>
                    <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                      Header Accent Divider Color
                    </label>
                    <select
                      value={formSettings.headerAccentColor}
                      onChange={(e) =>
                        setFormSettings({
                          ...formSettings,
                          headerAccentColor: e.target.value,
                        })
                      }
                      className="w-full px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    >
                      <option value="#f59e0b">AGA Amber Gold (#f59e0b)</option>
                      <option value="#2563eb">AGA Royal Blue (#2563eb)</option>
                      <option value="#dc2626">Crimson Red (#dc2626)</option>
                      <option value="#059669">Emerald Green (#059669)</option>
                      <option value="#0f172a">Dark Slate (#0f172a)</option>
                    </select>

                    {/* Color Quick Presets */}
                    <div className="flex items-center gap-2 mt-2">
                      <span className="text-[10px] text-gray-500 font-semibold flex items-center gap-1">
                        <Palette className="w-3 h-3 text-blue-500" />
                        Presets:
                      </span>
                      <button
                        type="button"
                        onClick={() => setFormSettings({ ...formSettings, headerAccentColor: "#f59e0b" })}
                        className={`w-5 h-5 rounded-full border-2 transition-transform cursor-pointer ${
                          formSettings.headerAccentColor === "#f59e0b" ? "border-slate-900 dark:border-white scale-125 shadow-xs" : "border-transparent"
                        }`}
                        style={{ backgroundColor: "#f59e0b" }}
                        title="AGA Amber Gold"
                      />
                      <button
                        type="button"
                        onClick={() => setFormSettings({ ...formSettings, headerAccentColor: "#2563eb" })}
                        className={`w-5 h-5 rounded-full border-2 transition-transform cursor-pointer ${
                          formSettings.headerAccentColor === "#2563eb" ? "border-slate-900 dark:border-white scale-125 shadow-xs" : "border-transparent"
                        }`}
                        style={{ backgroundColor: "#2563eb" }}
                        title="AGA Royal Blue"
                      />
                      <button
                        type="button"
                        onClick={() => setFormSettings({ ...formSettings, headerAccentColor: "#dc2626" })}
                        className={`w-5 h-5 rounded-full border-2 transition-transform cursor-pointer ${
                          formSettings.headerAccentColor === "#dc2626" ? "border-slate-900 dark:border-white scale-125 shadow-xs" : "border-transparent"
                        }`}
                        style={{ backgroundColor: "#dc2626" }}
                        title="Crimson Red"
                      />
                      <button
                        type="button"
                        onClick={() => setFormSettings({ ...formSettings, headerAccentColor: "#059669" })}
                        className={`w-5 h-5 rounded-full border-2 transition-transform cursor-pointer ${
                          formSettings.headerAccentColor === "#059669" ? "border-slate-900 dark:border-white scale-125 shadow-xs" : "border-transparent"
                        }`}
                        style={{ backgroundColor: "#059669" }}
                        title="Emerald Highway"
                      />
                      <button
                        type="button"
                        onClick={() => setFormSettings({ ...formSettings, headerAccentColor: "#0f172a" })}
                        className={`w-5 h-5 rounded-full border-2 transition-transform cursor-pointer ${
                          formSettings.headerAccentColor === "#0f172a" ? "border-slate-900 dark:border-white scale-125 shadow-xs" : "border-transparent"
                        }`}
                        style={{ backgroundColor: "#0f172a" }}
                        title="Dark Slate"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                      Watermark Text
                    </label>
                    <input
                      type="text"
                      value={formSettings.watermarkText}
                      onChange={(e) =>
                        setFormSettings({
                          ...formSettings,
                          watermarkText: e.target.value,
                        })
                      }
                      placeholder="e.g. OFFICIAL / CONFIDENTIAL"
                      className="w-full px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              {/* Submit Button */}
              <div className="pt-4 border-t border-gray-200 dark:border-slate-800 flex justify-end">
                <button
                  type="submit"
                  disabled={isSavingSettings}
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-md flex items-center gap-2 disabled:opacity-50 text-xs cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  {isSavingSettings ? "Saving Settings..." : "Save Corporate Settings & Print Template"}
                </button>
              </div>
            </form>
          </div>

          {/* Right Column: Real-Time Dynamic Live Letterhead Preview (6 cols) */}
          <div className="lg:col-span-6 flex flex-col items-center">
            {/* Multi-Document Type Switcher */}
            <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3 bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
              <div className="flex items-center gap-1.5 text-xs font-bold text-gray-800 dark:text-gray-200">
                <Eye className="w-4 h-4 text-blue-600" />
                <span>Live Document Preview:</span>
              </div>
              <div className="flex flex-wrap gap-1">
                <button
                  type="button"
                  onClick={() => setPreviewDocType("letter")}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-colors cursor-pointer ${
                    previewDocType === "letter"
                      ? "bg-blue-600 text-white shadow-xs"
                      : "bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
                  }`}
                >
                  Official Letter
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDocType("ipc")}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-colors cursor-pointer ${
                    previewDocType === "ipc"
                      ? "bg-blue-600 text-white shadow-xs"
                      : "bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
                  }`}
                >
                  IPC Certificate
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDocType("siv")}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-colors cursor-pointer ${
                    previewDocType === "siv"
                      ? "bg-blue-600 text-white shadow-xs"
                      : "bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
                  }`}
                >
                  Model-19 SIV
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDocType("payslip")}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-colors cursor-pointer ${
                    previewDocType === "payslip"
                      ? "bg-blue-600 text-white shadow-xs"
                      : "bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
                  }`}
                >
                  Salary Payslip
                </button>
              </div>
            </div>

            <CompanyLetterhead
              referenceNo={`${formSettings.refPrefix}2018/0921`}
              dateEt="ነሐሴ 1 ቀን 2018 ዓ.ም"
              settings={formSettings}
              className="transform origin-top scale-[0.80] sm:scale-90 transition-all shadow-xl"
            >
              {/* Document 1: Official Letter */}
              {previewDocType === "letter" && (
                <>
                  <div className="mb-6 space-y-1">
                    <p className="font-bold text-base text-gray-900 border-b-2 border-blue-900 inline-block pb-0.5">
                      አቶ ተሾመ አበበ
                    </p>
                    <p className="font-bold text-gray-800 underline">አዲስ አበባ</p>
                  </div>

                  <div className="text-center my-6">
                    <span className="font-bold text-base text-gray-900 underline decoration-2 inline-block">
                      ጉዳዩ: የኮንትራት የስራ ቅጥር ማራዘምን ይመለከታል ::
                    </span>
                  </div>

                  <div className="space-y-4 text-justify leading-relaxed text-sm font-serif">
                    <p>
                      እርስዎ በድርጅታችን ውስጥ በሰው ኃይል አስተዳደርና ልማት መምሪያ ስር በጣቢያ ሹፌት ኃላፊ የስራ መደብ ከግንቦት 01 ቀን 2012 ዓ.ም ጀምሮ ለ1(አንድ) ዓመት ኮንትራት ቅጥር በዋናው መ/ቤት የተቀጠሩ መሆኑ ይታወቃል : :
                    </p>
                    <p>
                      በዚህ መሰረት የስራ ውልዎ ለ1(አንድ) ዓመት የስራ ቀናት እንዲራዘም የተወሰነ ስለሆነ ከነሐሴ 1 ቀን 2018 እስከ ነሐሴ 30 ቀን 2019 ዓ.ም ጀምሮ የተራዘመ መሆኑን እየገለጽን የስራ ውልዎ የሚያበቃው ጳጉሜ 1 ቀን 2019 ዓ.ም መሆኑን አሳስባለሁ : :
                    </p>
                  </div>

                  <div className="mt-8 text-right font-serif">
                    <p className="mb-8">ከሰላምታ ጋር</p>
                    <div className="inline-block text-center border-t border-gray-400 pt-2 min-w-[200px]">
                      <p className="font-bold text-gray-900">
                        {formSettings.hrSignatoryName || "አቶ አበበ ከበደ"}
                      </p>
                      <p className="text-xs text-gray-700">
                        {formSettings.hrSignatoryTitle || "የሰው ኃይል አስተዳደርና ልማት መምሪያ ኃላፊ"}
                      </p>
                      <p className="text-[10px] text-gray-500">
                        {formSettings.companyNameAm || "ጠቅላይ ተቋራጭና ኢንጂነሪንግ ኢንተርፕራይዝ"}
                      </p>
                    </div>
                  </div>

                  <div className="mt-8 pt-4 border-t border-gray-200 text-xs font-serif text-gray-800">
                    <p className="font-bold mb-1">እንዲያውቁት / ግልባጭ፡</p>
                    <ul className="space-y-0.5 pl-4 list-disc text-[11px] text-gray-700">
                      <li>ለዋናው ሥራ አስኪያጅ</li>
                      <li>ለፋይናንስ መምሪያ</li>
                      <li>ለግል ማህደራቸው</li>
                      <li>ጠቅላይ ተቋራጭና ኢንጂነሪንግ ኢንተርፕራይዝ</li>
                    </ul>
                  </div>
                </>
              )}

              {/* Document 2: Interim Payment Certificate (IPC) */}
              {previewDocType === "ipc" && (
                <div className="space-y-4 text-xs font-sans">
                  <div className="text-center pb-2 border-b-2 border-slate-900">
                    <h2 className="text-base font-black uppercase tracking-wider text-slate-900">
                      Interim Payment Certificate (IPC #04)
                    </h2>
                    <p className="text-xs font-semibold text-slate-600">
                      የክፍያ ማረጋገጫ ሰርተፊኬት • Engineering &amp; Construction Division
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200 text-[11px]">
                    <div>
                      <p><strong>Project:</strong> Modjo-Hawassa Highway Project (Lot 3)</p>
                      <p><strong>Contractor:</strong> {formSettings.companyNameEn || "GENERAL CONTRACTOR & ENGINEERING ENTERPRISE"}</p>
                      <p><strong>Subcontractor:</strong> Berhan Structural Works PLC</p>
                    </div>
                    <div>
                      <p><strong>Certificate No:</strong> IPC-2018-004</p>
                      <p><strong>Valuation Period:</strong> መስከረም 1 - ጥቅምት 30, 2018 ዓ.ም</p>
                      <p><strong>TIN / VAT:</strong> {formSettings.tinNumber || "0012345678"} / {formSettings.vatNumber || "123456789"}</p>
                    </div>
                  </div>

                  <table className="w-full border-collapse border border-slate-300 text-[11px]">
                    <thead>
                      <tr className="bg-slate-800 text-white">
                        <th className="p-1.5 text-left border border-slate-400">Description / ዝርዝር</th>
                        <th className="p-1.5 text-right border border-slate-400">Amount (ETB)</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="p-1.5 border border-slate-200">1. Original Contract Value / ጠቅላላ የውል ዋጋ</td>
                        <td className="p-1.5 text-right font-mono border border-slate-200">18,500,000.00</td>
                      </tr>
                      <tr>
                        <td className="p-1.5 border border-slate-200">2. Cumulative Work Done to Date / እስከዛሬ የተከናወነ</td>
                        <td className="p-1.5 text-right font-mono border border-slate-200">8,570,000.00</td>
                      </tr>
                      <tr>
                        <td className="p-1.5 border border-slate-200">3. Less: Previous Certified / በቀደመው የተረጋገጠ</td>
                        <td className="p-1.5 text-right font-mono border border-slate-200">(6,420,000.00)</td>
                      </tr>
                      <tr className="bg-blue-50 font-bold">
                        <td className="p-1.5 border border-slate-200 text-blue-900">4. This Period Gross Value / የዚህ ዙር ጠቅላላ</td>
                        <td className="p-1.5 text-right font-mono border border-slate-200 text-blue-900">2,150,000.00</td>
                      </tr>
                      <tr>
                        <td className="p-1.5 border border-slate-200 text-rose-700">5. Less: Retention (5%) / የመያዣ ገንዘብ ቅናሽ</td>
                        <td className="p-1.5 text-right font-mono border border-slate-200 text-rose-700">(107,500.00)</td>
                      </tr>
                      <tr>
                        <td className="p-1.5 border border-slate-200 text-rose-700">6. Less: Withholding Tax (2%) / የገቢ ግብር ቅናሽ</td>
                        <td className="p-1.5 text-right font-mono border border-slate-200 text-rose-700">(40,850.00)</td>
                      </tr>
                      <tr>
                        <td className="p-1.5 border border-slate-200 text-emerald-700">7. Add: Value Added Tax (VAT 15%) / የተጨማሪ እሴት ታክስ</td>
                        <td className="p-1.5 text-right font-mono border border-slate-200 text-emerald-700">+306,375.00</td>
                      </tr>
                      <tr className="bg-emerald-100/80 font-black text-xs text-emerald-950">
                        <td className="p-2 border border-slate-400">NET AMOUNT CERTIFIED FOR PAYMENT / የሚከፈል የተጣራ</td>
                        <td className="p-2 text-right font-mono border border-slate-400">2,308,025.00 ETB</td>
                      </tr>
                    </tbody>
                  </table>

                  <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-300 text-center text-[10px]">
                    <div>
                      <div className="h-10 border-b border-dashed border-slate-400 mb-1"></div>
                      <p className="font-bold">Resident Engineer</p>
                      <p className="text-slate-500">Checked &amp; Certified</p>
                    </div>
                    <div>
                      <div className="h-10 border-b border-dashed border-slate-400 mb-1"></div>
                      <p className="font-bold">Project Manager</p>
                      <p className="text-slate-500">Verified &amp; Recommended</p>
                    </div>
                    <div>
                      <div className="h-10 border-b border-dashed border-slate-400 mb-1"></div>
                      <p className="font-bold">{formSettings.defaultSignatoryName || "General Manager"}</p>
                      <p className="text-slate-500">Executive Approval</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Document 3: Store Issue Voucher (SIV - Model-19) */}
              {previewDocType === "siv" && (
                <div className="space-y-4 text-xs font-sans">
                  <div className="text-center pb-2 border-b-2 border-slate-900">
                    <h2 className="text-base font-black uppercase tracking-wider text-slate-900">
                      Store Issue Voucher (SIV / ሞዴል 19)
                    </h2>
                    <p className="text-xs font-semibold text-slate-600">
                      የእቃ ወጪ ማዘዣና ደረሰኝ • Warehouse Inventory Control
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200 text-[11px]">
                    <div>
                      <p><strong>Issuing Store:</strong> Akaki Central Warehouse</p>
                      <p><strong>Department / Project:</strong> G+12 Headquarters Project</p>
                      <p><strong>Receiver Name:</strong> Eng. Yonas Tadesse</p>
                    </div>
                    <div>
                      <p><strong>SIV Voucher No:</strong> SIV-2018-0412</p>
                      <p><strong>Issue Date (E.C.):</strong> ጥቅምት 12 ቀን 2018 ዓ.ም</p>
                      <p><strong>Purpose:</strong> Column &amp; Beam Rebar Reinforcement</p>
                    </div>
                  </div>

                  <table className="w-full border-collapse border border-slate-300 text-[11px]">
                    <thead>
                      <tr className="bg-slate-800 text-white">
                        <th className="p-1.5 text-center border border-slate-400 w-10">No.</th>
                        <th className="p-1.5 text-left border border-slate-400">Material Description</th>
                        <th className="p-1.5 text-center border border-slate-400 w-16">Unit</th>
                        <th className="p-1.5 text-right border border-slate-400 w-20">Qty Issued</th>
                        <th className="p-1.5 text-right border border-slate-400 w-24">Unit Rate</th>
                        <th className="p-1.5 text-right border border-slate-400 w-28">Total Cost</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="p-1.5 text-center border border-slate-200">1</td>
                        <td className="p-1.5 border border-slate-200 font-medium">Deformed Rebar Φ20mm (Grade 60)</td>
                        <td className="p-1.5 text-center border border-slate-200">Pcs</td>
                        <td className="p-1.5 text-right font-mono border border-slate-200">400</td>
                        <td className="p-1.5 text-right font-mono border border-slate-200">1,850.00</td>
                        <td className="p-1.5 text-right font-mono border border-slate-200">740,000.00</td>
                      </tr>
                      <tr>
                        <td className="p-1.5 text-center border border-slate-200">2</td>
                        <td className="p-1.5 border border-slate-200 font-medium">Portland Pozzolana Cement (PPC 42.5N)</td>
                        <td className="p-1.5 text-center border border-slate-200">Bag</td>
                        <td className="p-1.5 text-right font-mono border border-slate-200">250</td>
                        <td className="p-1.5 text-right font-mono border border-slate-200">820.00</td>
                        <td className="p-1.5 text-right font-mono border border-slate-200">205,000.00</td>
                      </tr>
                      <tr>
                        <td className="p-1.5 text-center border border-slate-200">3</td>
                        <td className="p-1.5 border border-slate-200 font-medium">Hydraulic Oil ISO VG-68</td>
                        <td className="p-1.5 text-center border border-slate-200">Drum</td>
                        <td className="p-1.5 text-right font-mono border border-slate-200">4</td>
                        <td className="p-1.5 text-right font-mono border border-slate-200">38,500.00</td>
                        <td className="p-1.5 text-right font-mono border border-slate-200">154,000.00</td>
                      </tr>
                      <tr className="bg-slate-100 font-bold text-slate-900">
                        <td colSpan={5} className="p-2 text-right border border-slate-300">TOTAL ISSUE VALUE (ETB):</td>
                        <td className="p-2 text-right font-mono border border-slate-300 text-blue-700">1,099,000.00</td>
                      </tr>
                    </tbody>
                  </table>

                  <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-300 text-center text-[10px]">
                    <div>
                      <div className="h-8 border-b border-dashed border-slate-400 mb-1"></div>
                      <p className="font-bold">Storekeeper (የእቃ ግምጃ ቤት ኃላፊ)</p>
                    </div>
                    <div>
                      <div className="h-8 border-b border-dashed border-slate-400 mb-1"></div>
                      <p className="font-bold">Authorized By (የፈቀደው ኃላፊ)</p>
                    </div>
                    <div>
                      <div className="h-8 border-b border-dashed border-slate-400 mb-1"></div>
                      <p className="font-bold">Received By (የተረካቢ ፊርማ)</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Document 4: Salary Payslip */}
              {previewDocType === "payslip" && (
                <div className="space-y-4 text-xs font-sans">
                  <div className="text-center pb-2 border-b-2 border-slate-900">
                    <h2 className="text-base font-black uppercase tracking-wider text-slate-900">
                      Confidential Salary Slip (የደመወዝ ወረቀት)
                    </h2>
                    <p className="text-xs font-semibold text-slate-600">
                      Period: ጥቅምት 2018 ዓ.ም (Tikimt 2018 E.C.) • Proclamation No. 1156/2019
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200 text-[11px]">
                    <div>
                      <p><strong>Employee:</strong> Dawit Hailu (ENG-1049)</p>
                      <p><strong>Designation:</strong> Senior Structural Engineer</p>
                      <p><strong>Department:</strong> Engineering &amp; Design</p>
                    </div>
                    <div>
                      <p><strong>Bank:</strong> Commercial Bank of Ethiopia (CBE)</p>
                      <p><strong>Account No:</strong> 1000293847291</p>
                      <p><strong>TIN / Pension No:</strong> 0049281729 / POEPA-88219</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {/* Gross Earnings */}
                    <div className="border border-slate-300 rounded-lg overflow-hidden">
                      <div className="bg-slate-800 text-white p-1.5 font-bold text-center">EARNINGS / ገቢዎች</div>
                      <table className="w-full text-[11px]">
                        <tbody>
                          <tr className="border-b border-slate-100">
                            <td className="p-1.5">Basic Salary (መሰረታዊ ደመወዝ)</td>
                            <td className="p-1.5 text-right font-mono">48,000.00</td>
                          </tr>
                          <tr className="border-b border-slate-100">
                            <td className="p-1.5">Transport Allowance (የመጓጓዣ አበል)</td>
                            <td className="p-1.5 text-right font-mono">4,000.00</td>
                          </tr>
                          <tr className="border-b border-slate-100">
                            <td className="p-1.5">Site Hardship Allowance (የሳይት አበል)</td>
                            <td className="p-1.5 text-right font-mono">8,000.00</td>
                          </tr>
                          <tr className="bg-blue-50 font-bold text-blue-900">
                            <td className="p-1.5">GROSS EARNINGS:</td>
                            <td className="p-1.5 text-right font-mono">60,000.00</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>

                    {/* Deductions */}
                    <div className="border border-slate-300 rounded-lg overflow-hidden">
                      <div className="bg-slate-800 text-white p-1.5 font-bold text-center">STATUTORY DEDUCTIONS / ተቀናሾች</div>
                      <table className="w-full text-[11px]">
                        <tbody>
                          <tr className="border-b border-slate-100">
                            <td className="p-1.5">Income Tax (የገቢ ግብር - Procl. 979)</td>
                            <td className="p-1.5 text-right font-mono text-rose-700">13,425.00</td>
                          </tr>
                          <tr className="border-b border-slate-100">
                            <td className="p-1.5">Employee Pension 7% (የጡረታ መዋጮ)</td>
                            <td className="p-1.5 text-right font-mono text-rose-700">3,360.00</td>
                          </tr>
                          <tr className="border-b border-slate-100">
                            <td className="p-1.5">Employee Loan Deduction (የብድር ክፍያ)</td>
                            <td className="p-1.5 text-right font-mono text-rose-700">4,500.00</td>
                          </tr>
                          <tr className="bg-rose-50 font-bold text-rose-900">
                            <td className="p-1.5">TOTAL DEDUCTIONS:</td>
                            <td className="p-1.5 text-right font-mono">21,285.00</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="p-3 bg-emerald-100 border border-emerald-300 rounded-xl flex items-center justify-between">
                    <div>
                      <span className="text-xs font-black text-emerald-950 uppercase tracking-wider block">
                        NET PAYABLE SALARY / የተጣራ ተከፋይ ደመወዝ
                      </span>
                      <span className="text-[10px] text-emerald-800 font-medium">Direct Bank Transfer Advice Dispatched</span>
                    </div>
                    <div className="text-lg font-black font-mono text-emerald-900">
                      38,715.00 ETB
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-300 text-center text-[10px]">
                    <div>
                      <div className="h-8 border-b border-dashed border-slate-400 mb-1"></div>
                      <p className="font-bold">{formSettings.hrSignatoryName || "HR Director"} (HR Approval)</p>
                    </div>
                    <div>
                      <div className="h-8 border-b border-dashed border-slate-400 mb-1"></div>
                      <p className="font-bold">{formSettings.defaultSignatoryName || "Finance Director"} (Finance Certification)</p>
                    </div>
                  </div>
                </div>
              )}
            </CompanyLetterhead>
          </div>
        </div>
      )}

      {/* Tab 7: Ethiopian Calendar & Time Architecture */}
      {activeTab === "calendar" && (
        <div className="space-y-6">
          {/* Header Card */}
          <div className="bg-gradient-to-r from-emerald-800 via-teal-800 to-slate-900 rounded-2xl p-6 text-white shadow-md">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="p-2 rounded-xl bg-white/10 backdrop-blur-xs border border-white/20">
                    <Calendar className="w-5 h-5 text-emerald-300" />
                  </span>
                  <h2 className="text-xl font-bold tracking-tight">
                    የኢትዮጵያ ዘመን እና ሰዓት አቆጣጠር ሥርዓት
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-400 text-emerald-950">
                    13 Months of Sunshine
                  </span>
                </div>
                <p className="text-xs text-emerald-100/90 max-w-2xl leading-relaxed">
                  Native Ethiopian Calendar (ዓመተ ምሕረት / Geez Calendar) and East African Sunrise Time (የኢትዮጵያ ሰዓት) architecture. Automatically synchronizes statutory construction schedules, labor contracts, equipment rentals, official letters, and payroll.
                </p>
              </div>

              <div className="bg-white/10 backdrop-blur-xs border border-white/20 rounded-xl p-4 text-right">
                <div className="text-[10px] uppercase font-semibold text-emerald-300 tracking-wider">
                  Live System Standard
                </div>
                <div className="text-lg font-bold">
                  {formatEthiopianDate(new Date(), "long")}
                </div>
                <div className="text-xs text-emerald-200 flex items-center justify-end gap-1.5 mt-0.5 font-medium">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{getEthiopianTime(new Date()).formattedAm}</span>
                  <span>•</span>
                  <span>East Africa Time (UTC+3)</span>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800">
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Calendar Engine</span>
              <div className="text-base font-bold text-emerald-700 dark:text-emerald-400 mt-1">
                Bilingual Dual-Engine
              </div>
              <p className="text-[11px] text-gray-500 mt-0.5">ዓ.ም (E.C.) ↔ Gregorian (G.C.)</p>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800">
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Time Offset Formula</span>
              <div className="text-base font-bold text-blue-700 dark:text-blue-400 mt-1">
                6-Hour Sunrise Shift
              </div>
              <p className="text-[11px] text-gray-500 mt-0.5">06:00 GC = 12:00 ሰዓት (ጠዋት)</p>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800">
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Timezone Context</span>
              <div className="text-base font-bold text-purple-700 dark:text-purple-400 mt-1">
                EAT (UTC+03:00)
              </div>
              <p className="text-[11px] text-gray-500 mt-0.5">Africa/Addis_Ababa deterministic</p>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800">
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Labour Proclamation</span>
              <div className="text-base font-bold text-amber-700 dark:text-amber-400 mt-1">
                Proc. No. 1156/2019
              </div>
              <p className="text-[11px] text-gray-500 mt-0.5">Statutory Leave &amp; Holidays</p>
            </div>
          </div>

          {/* Section: The 13 Months of the Ethiopian Year */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                  <Calendar className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                    የኢትዮጵያ 13ቱ ወራት (The 13 Months of the Ethiopian Calendar)
                  </h3>
                  <p className="text-xs text-gray-500">
                    Twelve 30-day standard months and the 13th month of Pagume (5 or 6 days in leap years).
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3">
              {ETHIOPIAN_MONTHS.map((m) => (
                <div
                  key={m.id}
                  className="p-3 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-850 hover:border-emerald-400 dark:hover:border-emerald-600 transition"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-400">
                      {m.id}
                    </span>
                    <span className="text-xs font-serif text-gray-400">{m.geezNumeral}</span>
                  </div>
                  <div className="mt-1 font-bold text-sm text-gray-900 dark:text-white">
                    {m.nameAm}
                  </div>
                  <div className="text-[11px] text-gray-500 dark:text-gray-400 font-medium">
                    {m.nameEn}
                  </div>
                  <div className="mt-2 pt-2 border-t border-gray-200 dark:border-slate-800 flex justify-between text-[10px] text-gray-500">
                    <span>{m.gregStart}</span>
                    <span className="font-semibold">{m.days} ቀናት</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section: Ethiopian 12-Hour Sunrise Time Standard */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
                  <Clock className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                    የኢትዮጵያ ሰዓት አቆጣጠር (12-Hour Cultural Sunrise Time System)
                  </h3>
                  <p className="text-xs text-gray-500">
                    In Ethiopian cultural and statutory business practices, 1:00 starts at sunrise (07:00 GC).
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-amber-900 dark:text-amber-300">ጠዋት (Morning)</span>
                  <span className="text-[10px] bg-amber-200 dark:bg-amber-900 px-1.5 py-0.5 rounded font-semibold text-amber-950 dark:text-amber-200">
                    Q1
                  </span>
                </div>
                <div className="text-sm font-bold text-gray-900 dark:text-white">
                  12:00 - 5:59 ሰዓት
                </div>
                <div className="text-[11px] text-gray-600 dark:text-gray-400">
                  GC: 06:00 AM - 11:59 AM
                </div>
                <p className="text-[10px] text-gray-500 pt-1">Construction site morning shifts and equipment mobilization.</p>
              </div>

              <div className="p-4 rounded-xl bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-800 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-orange-900 dark:text-orange-300">ከሰዓት / ቀን (Afternoon)</span>
                  <span className="text-[10px] bg-orange-200 dark:bg-orange-900 px-1.5 py-0.5 rounded font-semibold text-orange-950 dark:text-orange-200">
                    Q2
                  </span>
                </div>
                <div className="text-sm font-bold text-gray-900 dark:text-white">
                  6:00 - 11:59 ሰዓት
                </div>
                <div className="text-[11px] text-gray-600 dark:text-gray-400">
                  GC: 12:00 PM - 05:59 PM
                </div>
                <p className="text-[10px] text-gray-500 pt-1">Midday concrete pouring, material inspections, and dispatch.</p>
              </div>

              <div className="p-4 rounded-xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-indigo-900 dark:text-indigo-300">ምሽት (Evening)</span>
                  <span className="text-[10px] bg-indigo-200 dark:bg-indigo-900 px-1.5 py-0.5 rounded font-semibold text-indigo-950 dark:text-indigo-200">
                    Q3
                  </span>
                </div>
                <div className="text-sm font-bold text-gray-900 dark:text-white">
                  12:00 - 5:59 ሰዓት
                </div>
                <div className="text-[11px] text-gray-600 dark:text-gray-400">
                  GC: 06:00 PM - 11:59 PM
                </div>
                <p className="text-[10px] text-gray-500 pt-1">Yard security handover and evening warehouse tallying.</p>
              </div>

              <div className="p-4 rounded-xl bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-purple-900 dark:text-purple-300">ሌሊት (Night)</span>
                  <span className="text-[10px] bg-purple-200 dark:bg-purple-900 px-1.5 py-0.5 rounded font-semibold text-purple-950 dark:text-purple-200">
                    Q4
                  </span>
                </div>
                <div className="text-sm font-bold text-gray-900 dark:text-white">
                  6:00 - 11:59 ሰዓት
                </div>
                <div className="text-[11px] text-gray-600 dark:text-gray-400">
                  GC: 12:00 AM - 05:59 AM
                </div>
                <p className="text-[10px] text-gray-500 pt-1">Overnight road corridor paving and security surveillance.</p>
              </div>
            </div>
          </div>

          {/* Section: Statutory Ethiopian Public Holidays */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                  <Calendar className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                    ሕጋዊ የበዓላት ቀናት (Statutory Public Holidays Proclamation)
                  </h3>
                  <p className="text-xs text-gray-500">
                    Official paid non-working days for company workforce under Ethiopian Labour Proclamation No. 1156/2019.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {STATUTORY_ETHIOPIAN_HOLIDAYS.map((h, i) => {
                const mInfo = ETHIOPIAN_MONTHS[h.ethMonth - 1];
                const gcDate = ethiopianToGregorian({
                  year: 2019,
                  month: h.ethMonth,
                  day: h.ethDay,
                });
                const gcEat = new Date(gcDate.getTime() + 3 * 3600 * 1000);
                const gcFormatted = `${String(gcEat.getUTCDate()).padStart(2, "0")}/${String(
                  gcEat.getUTCMonth() + 1
                ).padStart(2, "0")}/${gcEat.getUTCFullYear()}`;

                return (
                  <div
                    key={i}
                    className="p-3 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-850 flex items-center justify-between"
                  >
                    <div>
                      <div className="font-bold text-xs text-gray-900 dark:text-white">
                        {h.nameAm}
                      </div>
                      <div className="text-[11px] text-gray-500">{h.nameEn}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                        {mInfo?.nameAm} {h.ethDay} ቀን
                      </div>
                      <div className="text-[10px] text-gray-400 font-mono">{gcFormatted} GC</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Tab 8: Display & Graphics Style Studio (Multi-Device Engine) */}
      {activeTab === "displayStudio" && (
        <div className="space-y-6">
          <DisplayStudioWorkspace isEmbedded={true} />
        </div>
      )}

      {/* Enterprise Interactive Photo Cropper Modal */}
      {cropperConfig.isOpen && (
        <PhotoCropperModal
          isOpen={cropperConfig.isOpen}
          imageSrc={cropperConfig.imageSrc}
          target={cropperConfig.target}
          title={cropperConfig.title}
          onClose={() => setCropperConfig((prev) => ({ ...prev, isOpen: false }))}
          onCropComplete={handleApplyCroppedAsset}
        />
      )}
    </div>
  );
}


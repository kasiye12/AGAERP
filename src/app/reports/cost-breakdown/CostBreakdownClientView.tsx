"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import {
  FileSpreadsheet,
  FileText,
  Printer,
  Filter,
  BarChart3,
  Calendar,
  Search,
  ArrowUpDown,
  TrendingUp,
  TrendingDown,
  Building2,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Eye,
  ChevronDown,
  ChevronRight,
  Layers,
  Sparkles,
  Info,
  LayoutGrid,
  Calculator,
  Plus,
  SlidersHorizontal,
  HardHat,
  Package,
  Wrench,
  DollarSign,
  Edit,
  Trash2,
  Download,
} from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { TNT_EXCEL_LOGO_BASE64 } from "./excelLogo";
import {
  CategoryGroup,
  CostBreakdownLineItem,
  CostBreakdownSummary,
} from "./types";
import { CANONICAL_CATEGORIES, computeSummary } from "./data";
import { CostBreakdownDrawer } from "./CostBreakdownDrawer";
import { CostBreakdownModal } from "./CostBreakdownModal";
import { generateCostBreakdownPdf } from "./generateCostBreakdownPdf";

interface ProjectOption {
  id: string;
  name: string;
  code: string;
  boqItemsCount?: number;
}

interface CostBreakdownClientViewProps {
  initialCategories?: CategoryGroup[];
  projects?: ProjectOption[];
  companySetting?: {
    companyNameEn?: string | null;
    companyNameAm?: string | null;
    logoUrl?: string | null;
    phone?: string | null;
    email?: string | null;
    tinNumber?: string | null;
    vatNumber?: string | null;
    address?: string | null;
    grade?: string | null;
    poBox?: string | null;
  } | null;
  defaultProjectId?: string;
  defaultProjectName?: string;
  selectedProjectId?: string;
  selectedProjectName?: string;
  targetProject?: {
    id: string;
    name: string;
    code: string;
    budget: number;
    status: string;
    boqItemsCount: number;
  } | null;
  isDemo?: boolean;
}

type ViewPreset = "all" | "labour" | "material" | "equipment" | "summary";

export function CostBreakdownClientView({
  initialCategories,
  projects = [],
  companySetting,
  defaultProjectId,
  defaultProjectName,
  selectedProjectId,
  selectedProjectName,
  targetProject,
  isDemo = false,
}: CostBreakdownClientViewProps) {
  const router = useRouter();
  const pathname = usePathname();

  // Master Category Data State
  const [categories, setCategories] = useState<CategoryGroup[]>(
    initialCategories || (isDemo ? CANONICAL_CATEGORIES : [])
  );

  // Synchronize state when initialCategories changes from server re-fetch
  useEffect(() => {
    if (initialCategories) {
      setCategories(initialCategories);
    }
  }, [initialCategories]);

  // Active Project ID for selector
  const [activeProjectId, setActiveProjectId] = useState<string>(
    selectedProjectId || defaultProjectId || (targetProject ? targetProject.id : "all")
  );

  useEffect(() => {
    if (selectedProjectId) {
      setActiveProjectId(selectedProjectId);
      setSelectedCategory("All categories");
    }
  }, [selectedProjectId]);

  // Preset Views: all, labour, material, equipment, summary
  const [activePreset, setActivePreset] = useState<ViewPreset>("all");

  // Filter States
  const [selectedCategory, setSelectedCategory] = useState<string>("All categories");
  const [selectedStatus, setSelectedStatus] = useState<string>("All");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Handle switching projects: navigates to update server data
  const handleProjectChange = (newId: string) => {
    setActiveProjectId(newId);
    setSelectedCategory("All categories");
    if (newId === "demo") {
      router.push(`${pathname}?demo=true`);
    } else if (newId === "all") {
      router.push(`${pathname}?projectId=all`);
    } else {
      router.push(`${pathname}?projectId=${newId}`);
    }
  };

  // Drawer inspection state
  const [selectedItem, setSelectedItem] = useState<CostBreakdownLineItem | null>(null);

  // Intake / Edit Modal State
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingItem, setEditingItem] = useState<CostBreakdownLineItem | null>(null);

  // Save new / edited item handler
  const handleSaveItem = (savedItem: CostBreakdownLineItem) => {
    setCategories((prev) => {
      const targetGroupId =
        savedItem.category === "A"
          ? "substructure"
          : savedItem.category === "B"
          ? "superstructure"
          : "uncategorized";

      return prev.map((group) => {
        if (group.id === targetGroupId) {
          const exists = group.items.some((i) => i.id === savedItem.id);
          const nextItems = exists
            ? group.items.map((i) => (i.id === savedItem.id ? savedItem : i))
            : [savedItem, ...group.items];

          const rev = nextItems.reduce((acc, i) => acc + i.revenue, 0);
          const bud = nextItems.reduce((acc, i) => acc + i.totalBudget, 0);
          const pl = rev - bud;

          return {
            ...group,
            items: nextItems,
            totalRevenue: rev,
            totalBudget: bud,
            totalPl: pl,
            marginPercent: rev > 0 ? Number(((pl / rev) * 100).toFixed(1)) : 0,
          };
        }
        return group;
      });
    });
  };

  // Delete item handler
  const handleDeleteItem = (itemId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!confirm("Are you sure you want to remove this BOQ line item?")) return;

    setCategories((prev) =>
      prev.map((group) => {
        const nextItems = group.items.filter((i) => i.id !== itemId);
        const rev = nextItems.reduce((acc, i) => acc + i.revenue, 0);
        const bud = nextItems.reduce((acc, i) => acc + i.totalBudget, 0);
        const pl = rev - bud;

        return {
          ...group,
          items: nextItems,
          totalRevenue: rev,
          totalBudget: bud,
          totalPl: pl,
          marginPercent: rev > 0 ? Number(((pl / rev) * 100).toFixed(1)) : 0,
        };
      })
    );
  };

  // Filter application
  const filteredGroups = useMemo(() => {
    return categories
      .map((group) => {
        // Category filter check
        if (selectedCategory !== "All categories") {
          if (group.title !== selectedCategory && group.id !== selectedCategory) {
            return null;
          }
        }

        // Filter items within group
        const matchingItems = group.items.filter((item) => {
          // Status filter
          if (selectedStatus !== "All" && item.status !== selectedStatus) {
            return false;
          }

          // Search Query
          if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase().trim();
            const matchesMeta =
              item.itemNo.toLowerCase().includes(q) ||
              item.description.toLowerCase().includes(q) ||
              item.unit.toLowerCase().includes(q);
            const matchesLabour = item.labour.some((l) =>
              l.trade.toLowerCase().includes(q)
            );
            const matchesMaterial = item.material.some((m) =>
              m.desc.toLowerCase().includes(q)
            );
            const matchesEquipment = item.equipment.some((e) =>
              e.desc.toLowerCase().includes(q)
            );

            if (
              !matchesMeta &&
              !matchesLabour &&
              !matchesMaterial &&
              !matchesEquipment
            ) {
              return false;
            }
          }

          // Date Range
          if (startDate && item.startDate) {
            if (new Date(item.startDate) < new Date(startDate)) return false;
          }
          if (endDate && item.endDate) {
            if (new Date(item.endDate) > new Date(endDate)) return false;
          }

          return true;
        });

        if (
          matchingItems.length === 0 &&
          (searchQuery.trim() || selectedStatus !== "All" || selectedCategory !== "All categories")
        ) {
          return null;
        }

        const rev = matchingItems.reduce((acc, i) => acc + i.revenue, 0);
        const bud = matchingItems.reduce((acc, i) => acc + i.totalBudget, 0);
        const pl = rev - bud;
        const margin = rev > 0 ? (pl / rev) * 100 : 0;

        return {
          ...group,
          totalRevenue: rev,
          totalBudget: bud,
          totalPl: pl,
          marginPercent: Number(margin.toFixed(1)),
          items: matchingItems,
        };
      })
      .filter(Boolean) as CategoryGroup[];
  }, [categories, activeProjectId, selectedCategory, selectedStatus, searchQuery, startDate, endDate]);

  // Overall Summary
  const summary: CostBreakdownSummary = useMemo(() => {
    return computeSummary(filteredGroups);
  }, [filteredGroups]);

  // Determine active columns by preset
  const showLabour = activePreset === "all" || activePreset === "labour";
  const showMaterial = activePreset === "all" || activePreset === "material";
  const showEquipment = activePreset === "all" || activePreset === "equipment";
  const showSummary = true;

  // Download real PDF file matching exact active filters & preset
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  const handleDownloadPDF = async () => {
    setIsDownloadingPdf(true);
    try {
      const projectName =
        targetProject?.name ||
        selectedProjectName ||
        projects.find((p) => p.id === activeProjectId)?.name ||
        "All Projects";
      const projectCode =
        targetProject?.code ||
        projects.find((p) => p.id === activeProjectId)?.code ||
        "";

      generateCostBreakdownPdf({
        groups: filteredGroups,
        summary,
        projectName,
        projectCode,
        selectedCategory,
        selectedStatus,
        searchQuery,
        activePreset,
        companySetting,
      });
    } catch (err) {
      console.error("Client PDF generation error, falling back to print dialog:", err);
      window.print();
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  // Formatted HTML Excel Export with official letterhead, logo, colors & table styles
  const handleExportStyledExcel = () => {
    const companyEn = companySetting?.companyNameEn || "TNT CONSTRUCTION & TRADING PLC";
    const companyAm = companySetting?.companyNameAm || "ቲ ኤን ቲ ኮንስትራክሽን እና ትሬዲንግ ኃ/የተ/የግ/ማ";
    const grade = companySetting?.grade || "Grade 1 General Contractor (GC-1 / BC-1)";
    const tin = companySetting?.tinNumber || "0048192841";
    const vat = companySetting?.vatNumber || "9812749102";
    const address = companySetting?.address || "Bole Sub-City, Addis Ababa, Ethiopia";
    const poBox = companySetting?.poBox || "190038";
    const phone = companySetting?.phone || "+251 11-663-12-60 / +251 911-653-212";
    const email = companySetting?.email || "info@tntconstruction.et";

    let tableHtml = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>30-Col Cost Breakdown</x:Name><x:WorksheetOptions><x:DisplayGridlines/><x:Print><x:ValidPrinterInfo/><x:Orientation>Landscape</x:Orientation></x:Print></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]-->
        <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
        <style>
          body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11px; color: #1e293b; margin: 15px; }
          table { border-collapse: collapse; width: 100%; mso-displayed-decimal-separator: "."; mso-displayed-thousand-separator: ","; }
          th, td { border: 1px solid #cbd5e1; padding: 6px 8px; font-size: 11px; }
          .hdr-boq { background-color: #1e40af; color: #ffffff; font-weight: bold; text-align: center; }
          .hdr-labour { background-color: #0284c7; color: #ffffff; font-weight: bold; text-align: center; }
          .hdr-material { background-color: #ea580c; color: #ffffff; font-weight: bold; text-align: center; }
          .hdr-equipment { background-color: #475569; color: #ffffff; font-weight: bold; text-align: center; }
          .hdr-summary { background-color: #0f172a; color: #ffffff; font-weight: bold; text-align: center; }
          .cat-band { background-color: #f1f5f9; font-weight: bold; font-size: 12px; color: #0f172a; border-top: 2px solid #94a3b8; border-bottom: 2px solid #94a3b8; }
          .grand-total { background-color: #0f172a; color: #ffffff; font-weight: bold; font-size: 12px; }
          .profit { color: #16a34a; font-weight: bold; }
          .loss { color: #dc2626; font-weight: bold; }
          .num { text-align: right; font-family: 'Consolas', 'Courier New', monospace; mso-number-format: "\\#\\,\\#\\#0\\.00"; }
          .center { text-align: center; }
          .left { text-align: left; }
        </style>
      </head>
      <body>
        <!-- OFFICIAL COMPANY LETTERHEAD -->
        <table style="width: 100%; border: none; margin-bottom: 12px;">
          <tr>
            <td rowspan="4" style="width: 85px; text-align: center; vertical-align: middle; border: 1px solid #cbd5e1; background-color: #ffffff; padding: 8px;">
              <img src="data:image/png;base64,${TNT_EXCEL_LOGO_BASE64}" width="70" height="70" alt="TNT Logo" style="display: block; margin: auto;" />
            </td>
            <td colspan="28" style="border: none; padding-left: 14px;">
              <span style="font-size: 18pt; font-weight: bold; color: #1e3a8a; letter-spacing: 0.5px;">${companyEn}</span>
            </td>
          </tr>
          <tr>
            <td colspan="28" style="border: none; padding-left: 14px;">
              <span style="font-size: 12pt; font-weight: bold; color: #334155;">${companyAm}</span>
              <span style="font-size: 10pt; color: #475569; font-style: italic; margin-left: 14px;">• ${grade} • ISO 9001:2015 Certified Enterprise</span>
            </td>
          </tr>
          <tr>
            <td colspan="28" style="border: none; padding-left: 14px; font-size: 9.5pt; color: #475569;">
              <strong>Head Office:</strong> ${address} | <strong>P.O. Box:</strong> ${poBox} | <strong>Tel:</strong> ${phone} | <strong>Email:</strong> ${email}
            </td>
          </tr>
          <tr>
            <td colspan="28" style="border: none; padding-left: 14px; font-size: 9.5pt; color: #475569;">
              <strong>TIN No:</strong> <span style="font-family: monospace; font-weight: bold; color: #1e293b;">${tin}</span> | 
              <strong>VAT Reg No:</strong> <span style="font-family: monospace; font-weight: bold; color: #1e293b;">${vat}</span> | 
              <strong>Website:</strong> www.tnt-constructions.com
            </td>
          </tr>
          <tr><td colspan="29" style="height: 10px; border: none;"></td></tr>
          <!-- REPORT TITLE BANNER -->
          <tr style="background-color: #1e3a8a; color: #ffffff;">
            <td colspan="29" style="text-align: center; font-size: 13pt; font-weight: bold; padding: 10px; border: 1px solid #1e3a8a; letter-spacing: 0.5px;">
              30-COLUMN BUDGET &amp; COST BREAKDOWN REPORT (ENGINEERING STANDARD)
            </td>
          </tr>
          <tr style="background-color: #f1f5f9; color: #334155; font-size: 10pt; font-weight: bold;">
            <td colspan="7" style="padding: 6px 10px; border: 1px solid #cbd5e1;">Project: <span style="color: #1e40af;">${targetProject ? `${targetProject.code} - ${targetProject.name}` : (selectedProjectName || (projects.find(p => p.id === activeProjectId)?.name) || "All Projects")}</span></td>
            <td colspan="8" style="padding: 6px 10px; border: 1px solid #cbd5e1;">Filter: <span style="color: #1e40af;">${selectedCategory}${selectedStatus !== "All" ? ` • ${selectedStatus}` : ""}${searchQuery ? ` • "${searchQuery}"` : ""}</span></td>
            <td colspan="7" style="padding: 6px 10px; border: 1px solid #cbd5e1;">Export Date: <span style="color: #1e40af;">${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span></td>
            <td colspan="7" style="padding: 6px 10px; border: 1px solid #cbd5e1;">Active Matrix: <span style="color: #1e40af;">${activePreset.toUpperCase()} (${summary.itemCount} Items)</span></td>
          </tr>
          <tr><td colspan="29" style="height: 10px; border: none;"></td></tr>
        </table>

        <!-- 30-COLUMN DATA TABLE -->
        <table>
          <thead>
            <tr>
              <th colspan="10" class="hdr-boq">BOQ METADATA &amp; REVENUE</th>
              <th colspan="5" class="hdr-labour">LABOUR</th>
              <th colspan="4" class="hdr-material">MATERIAL</th>
              <th colspan="6" class="hdr-equipment">EQUIPMENT</th>
              <th colspan="4" class="hdr-summary">FINANCIAL SUMMARY</th>
            </tr>
            <tr>
              <th class="hdr-boq">Cat</th>
              <th class="hdr-boq">Item No.</th>
              <th class="hdr-boq">DESCRIPTION</th>
              <th class="hdr-boq">Unit</th>
              <th class="hdr-boq">Rate</th>
              <th class="hdr-boq">Qty</th>
              <th class="hdr-boq">REVENUE</th>
              <th class="hdr-boq">Dur</th>
              <th class="hdr-boq">Start</th>
              <th class="hdr-boq">End</th>
              <th class="hdr-labour">TRADE</th>
              <th class="hdr-labour">NO.</th>
              <th class="hdr-labour">HOURS</th>
              <th class="hdr-labour">WAGE</th>
              <th class="hdr-labour">AMOUNT</th>
              <th class="hdr-material">Desc</th>
              <th class="hdr-material">Unit</th>
              <th class="hdr-material">QTY</th>
              <th class="hdr-material">RATE</th>
              <th class="hdr-equipment">DESC</th>
              <th class="hdr-equipment">DAYS</th>
              <th class="hdr-equipment">NO.</th>
              <th class="hdr-equipment">HOURS</th>
              <th class="hdr-equipment">RATE</th>
              <th class="hdr-equipment">AMOUNT</th>
              <th class="hdr-summary">TOTAL BUDGET</th>
              <th class="hdr-summary">P/L</th>
              <th class="hdr-summary">%</th>
              <th class="hdr-summary">STATUS</th>
            </tr>
          </thead>
          <tbody>
    `;

    if (filteredGroups.length === 0) {
      tableHtml += `
        <tr>
          <td colspan="29" style="text-align: center; padding: 25px; color: #64748b; font-style: italic; font-size: 12px;">
            No BOQ line items match the selected filter criteria (${selectedCategory}${selectedStatus !== "All" ? `, Status: ${selectedStatus}` : ""}${searchQuery ? `, Search: "${searchQuery}"` : ""}).
          </td>
        </tr>
      `;
    }

    filteredGroups.forEach((group) => {
      tableHtml += `
        <tr class="cat-band">
          <td colspan="29">${group.title}</td>
        </tr>
      `;

      group.items.forEach((item) => {
        const rowCount = Math.max(
          1,
          item.labour.length,
          item.material.length,
          item.equipment.length
        );

        for (let r = 0; r < rowCount; r++) {
          const l = item.labour[r] || null;
          const m = item.material[r] || null;
          const e = item.equipment[r] || null;
          const isFirst = r === 0;

          tableHtml += `
            <tr>
              <td class="center">${isFirst ? item.category || "-" : ""}</td>
              <td class="center font-bold">${isFirst ? item.itemNo : ""}</td>
              <td>${isFirst ? item.description : ""}</td>
              <td class="center">${isFirst ? item.unit : ""}</td>
              <td class="num">${isFirst ? item.rate.toFixed(2) : ""}</td>
              <td class="num">${isFirst ? item.qty.toFixed(2) : ""}</td>
              <td class="num" style="background:#eff6ff;">${isFirst ? item.revenue.toFixed(2) : ""}</td>
              <td class="center">${isFirst ? item.duration ?? "-" : ""}</td>
              <td class="center">${isFirst ? item.startDate ?? "-" : ""}</td>
              <td class="center">${isFirst ? item.endDate ?? "-" : ""}</td>
              <td>${l ? l.trade : "-"}</td>
              <td class="num">${l && l.no !== null ? l.no.toFixed(1) : "-"}</td>
              <td class="num">${l && l.hours !== null ? l.hours.toFixed(1) : "-"}</td>
              <td class="num">${l && l.wage !== null ? l.wage.toFixed(2) : "-"}</td>
              <td class="num">${l && l.amount !== null ? l.amount.toFixed(2) : "-"}</td>
              <td>${m ? m.desc : "-"}</td>
              <td class="center">${m ? m.unit ?? "-" : "-"}</td>
              <td class="num">${m && m.qty !== null ? m.qty.toFixed(2) : "-"}</td>
              <td class="num">${m && m.rate !== null ? m.rate.toFixed(2) : "-"}</td>
              <td>${e ? e.desc : "-"}</td>
              <td class="num">${e && e.days !== null ? e.days.toFixed(1) : "-"}</td>
              <td class="center">${e && e.no !== null ? e.no : "-"}</td>
              <td class="num">${e && e.hours !== null ? e.hours.toFixed(1) : "-"}</td>
              <td class="num">${e && e.rate !== null ? e.rate.toFixed(2) : "-"}</td>
              <td class="num">${e && e.amount !== null ? e.amount.toFixed(2) : "-"}</td>
              <td class="num font-bold" style="background:#f8fafc;">${isFirst ? item.totalBudget.toFixed(2) : ""}</td>
              <td class="num font-bold ${item.pl >= 0 ? "profit" : "loss"}">${isFirst ? item.pl.toFixed(2) : ""}</td>
              <td class="num font-bold ${item.pl >= 0 ? "profit" : "loss"}">${isFirst ? `${item.marginPercent}%` : ""}</td>
              <td class="center font-bold ${item.status === "PROFIT" ? "profit" : "loss"}">${isFirst ? item.status : ""}</td>
            </tr>
          `;
        }
      });
    });

    tableHtml += `
          </tbody>
          <tfoot>
            <tr class="grand-total">
              <td colspan="6" style="text-align:right;">GRAND TOTAL:</td>
              <td class="num" style="color:#4ade80;">${summary.totalRevenue.toFixed(2)}</td>
              <td colspan="18" style="text-align:center; color:#94a3b8;">TNT Engineering Cost Matrix</td>
              <td class="num">${summary.totalBudget.toFixed(2)}</td>
              <td class="num" style="color:${summary.totalPl >= 0 ? "#4ade80" : "#f87171"};">${summary.totalPl.toFixed(2)}</td>
              <td class="num" style="color:#4ade80;">${summary.marginPercent}%</td>
              <td class="center" style="background:${summary.status === "PROFIT" ? "#16a34a" : "#dc2626"}; color:#fff;">${summary.status}</td>
            </tr>
          </tfoot>
        </table>

        <!-- EXECUTIVE SIGN-OFF & AUTHORIZATION BLOCK -->
        <table style="width: 100%; margin-top: 25px; border: none;">
          <tr><td colspan="29" style="height: 15px; border: none;"></td></tr>
          <tr>
            <td colspan="9" style="border: 1px solid #94a3b8; background-color: #f8fafc; padding: 12px; vertical-align: top;">
              <div style="font-weight: bold; font-size: 10pt; color: #1e3a8a; text-transform: uppercase;">Prepared By:</div>
              <div style="font-size: 9pt; color: #475569; margin-top: 4px;">Cost Engineering &amp; Estimation Section</div>
              <div style="margin-top: 30px; border-bottom: 1px dashed #64748b; width: 85%;"></div>
              <div style="font-size: 8.5pt; color: #64748b; margin-top: 4px;">Signature &amp; Date: ____________________</div>
            </td>
            <td colspan="1" style="border: none;"></td>
            <td colspan="9" style="border: 1px solid #94a3b8; background-color: #f8fafc; padding: 12px; vertical-align: top;">
              <div style="font-weight: bold; font-size: 10pt; color: #1e3a8a; text-transform: uppercase;">Checked By:</div>
              <div style="font-size: 9pt; color: #475569; margin-top: 4px;">Commercial &amp; Contracts Administration Manager</div>
              <div style="margin-top: 30px; border-bottom: 1px dashed #64748b; width: 85%;"></div>
              <div style="font-size: 8.5pt; color: #64748b; margin-top: 4px;">Signature &amp; Date: ____________________</div>
            </td>
            <td colspan="1" style="border: none;"></td>
            <td colspan="9" style="border: 1px solid #94a3b8; background-color: #f8fafc; padding: 12px; vertical-align: top;">
              <div style="font-weight: bold; font-size: 10pt; color: #1e3a8a; text-transform: uppercase;">Approved By:</div>
              <div style="font-size: 9pt; color: #475569; margin-top: 4px;">General Manager / Deputy General Manager</div>
              <div style="margin-top: 30px; border-bottom: 1px dashed #64748b; width: 85%;"></div>
              <div style="font-size: 8.5pt; color: #64748b; margin-top: 4px;">Signature &amp; Official Seal: ____________________</div>
            </td>
          </tr>
          <tr>
            <td colspan="29" style="text-align: center; font-size: 8.5pt; color: #64748b; padding-top: 15px; border: none;">
              This official report is generated by TNT Construction &amp; Trading ERP CMS. All financial calculations comply with FIDIC / MoWUD Standard Conditions of Contract. Confidential &amp; Proprietary.
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;

    const blob = new Blob([tableHtml], {
      type: "application/vnd.ms-excel;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    const projectSlug = (targetProject?.code || selectedProjectName || "All_Projects").replace(/[^a-zA-Z0-9_-]/g, "_");
    const categorySlug = (selectedCategory || "All").replace(/[^a-zA-Z0-9_-]/g, "_");
    const dateStr = new Date().toISOString().split("T")[0];
    link.download = `30_Column_${projectSlug}_${categorySlug}_${dateStr}.xls`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Standard Filtered CSV Export for Data Analytics & External Tools
  const handleExportCsv = () => {
    let csv = "Item No,Category,Description,Unit,Rate (ETB),Quantity,Revenue (ETB),Duration,Labour Trade,Labour No,Labour Hours,Labour Wage,Labour Amount,Material Desc,Material Unit,Material Qty,Material Rate,Equipment Desc,Equipment Days,Equipment No,Equipment Hours,Equipment Rate,Equipment Amount,Total Budget (ETB),Net P/L (ETB),Margin (%),Status\r\n";

    filteredGroups.forEach((group) => {
      group.items.forEach((item) => {
        const rowCount = Math.max(1, item.labour.length, item.material.length, item.equipment.length);
        for (let r = 0; r < rowCount; r++) {
          const l = item.labour[r] || null;
          const m = item.material[r] || null;
          const e = item.equipment[r] || null;
          const isFirst = r === 0;

          const row = [
            `"${isFirst ? item.itemNo : ""}"`,
            `"${isFirst ? (item.category || group.title) : ""}"`,
            `"${isFirst ? item.description.replace(/"/g, '""') : ""}"`,
            `"${isFirst ? item.unit : ""}"`,
            isFirst ? item.rate : "",
            isFirst ? item.qty : "",
            isFirst ? item.revenue : "",
            isFirst ? (item.duration ?? "") : "",
            `"${l ? l.trade.replace(/"/g, '""') : ""}"`,
            l && l.no !== null ? l.no : "",
            l && l.hours !== null ? l.hours : "",
            l && l.wage !== null ? l.wage : "",
            l && l.amount !== null ? l.amount : "",
            `"${m ? m.desc.replace(/"/g, '""') : ""}"`,
            `"${m && m.unit ? m.unit : ""}"`,
            m && m.qty !== null ? m.qty : "",
            m && m.rate !== null ? m.rate : "",
            `"${e ? e.desc.replace(/"/g, '""') : ""}"`,
            e && e.days !== null ? e.days : "",
            e && e.no !== null ? e.no : "",
            e && e.hours !== null ? e.hours : "",
            e && e.rate !== null ? e.rate : "",
            e && e.amount !== null ? e.amount : "",
            isFirst ? item.totalBudget : "",
            isFirst ? item.pl : "",
            isFirst ? `${item.marginPercent}%` : "",
            `"${isFirst ? item.status : ""}"`,
          ];
          csv += row.join(",") + "\r\n";
        }
      });
    });

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    const projectSlug = (targetProject?.code || selectedProjectName || "All").replace(/[^a-zA-Z0-9_-]/g, "_");
    const categorySlug = (selectedCategory || "All").replace(/[^a-zA-Z0-9_-]/g, "_");
    const dateStr = new Date().toISOString().split("T")[0];
    link.download = `30_Column_${projectSlug}_${categorySlug}_${dateStr}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-3 sm:p-4 md:p-6 lg:p-8 space-y-6 print:min-h-0 print:p-0 print:m-0 print:space-y-4 print:bg-white print:text-black print:w-full">
      {/* GLOBAL LANDSCAPE PRINT STYLES */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
            @media print {
              @page {
                size: landscape !important;
                margin: 6mm 6mm 6mm 6mm !important;
              }
              body {
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
              }
              table {
                page-break-inside: auto;
              }
              tr {
                page-break-inside: avoid;
                page-break-after: auto;
              }
              thead {
                display: table-header-group;
              }
              tfoot {
                display: table-footer-group;
              }
            }
          `,
        }}
      />

      {/* REPORTS SUITE NAVIGATION TABS */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl px-3 py-1.5 shadow-2xs overflow-x-auto print:hidden">
        <nav className="flex space-x-2 text-xs font-semibold">
          <Link
            href="/reports"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <BarChart3 className="w-3.5 h-3.5 text-slate-400" />
            <span>Reports Hub</span>
          </Link>
          <Link
            href="/reports/smart-list"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <LayoutGrid className="w-3.5 h-3.5 text-blue-600" />
            <span>Smart List Reports</span>
            <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
              Axolon
            </span>
          </Link>
          <Link
            href="/reports/cost-breakdown"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 shadow-2xs"
          >
            <Calculator className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>30-Col Cost Breakdown</span>
            <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-emerald-200 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200">
              BOQ
            </span>
          </Link>
          <Link
            href="/reports/scheduled"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Calendar className="w-3.5 h-3.5 text-indigo-600" />
            <span>Scheduled Reports</span>
          </Link>
        </nav>
      </div>

      {/* 1. TOP HEADER & ACTIONS */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800 print:hidden">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-blue-600 text-white rounded-xl shadow-md shrink-0">
            <BarChart3 className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white">
                30-Column Budget &amp; Cost Breakdown Report
              </h1>
              <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                Engineering Standard
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Unit Rate BOQ vs Labour, Material &amp; Equipment Resource Cost Breakdown with Profitability Analysis
            </p>
          </div>
        </div>

        {/* Action Buttons: BOQ Register, New Item, Excel, PDF, Print */}
        <div className="flex items-center gap-2 self-start lg:self-center flex-wrap">
          {targetProject && (
            <Link
              href={`/projects/${targetProject.id}`}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 shadow-2xs transition-colors"
              title="Return to Project Command Hub"
            >
              <Building2 className="w-3.5 h-3.5 text-blue-600" />
              <span>Project Hub ({targetProject.code})</span>
            </Link>
          )}
          <Link
            href={targetProject ? `/boq-items?project=${targetProject.id}` : "/boq-items"}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 shadow-2xs transition-colors"
            title="Open BOQ & Costing Management Hub"
          >
            <Calculator className="w-3.5 h-3.5 text-blue-600" />
            <span>BOQ &amp; Costing</span>
          </Link>
          <Link
            href={targetProject ? `/boq-items/new?projectId=${targetProject.id}` : "/boq-items/new"}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>New BOQ Item</span>
          </Link>
          <button
            onClick={handleExportStyledExcel}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors cursor-pointer"
            title="Download official spreadsheet with company letterhead, logo and 30-column matrix"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Download Excel</span>
          </button>
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg bg-teal-600 hover:bg-teal-700 text-white shadow-xs transition-colors cursor-pointer"
            title="Export filtered records in standard CSV format"
          >
            <FileText className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={handleDownloadPDF}
            disabled={isDownloadingPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg bg-rose-600 hover:bg-rose-700 text-white shadow-xs transition-colors disabled:opacity-60 cursor-pointer"
            title="Download official 30-Column Cost Breakdown PDF report matching current filters"
          >
            <Download className="w-4 h-4" />
            <span>{isDownloadingPdf ? "Downloading..." : "Download PDF"}</span>
          </button>
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg bg-slate-800 hover:bg-slate-900 text-white dark:bg-slate-700 dark:hover:bg-slate-600 shadow-xs transition-colors cursor-pointer"
            title="Print report in landscape orientation"
          >
            <Printer className="w-4 h-4" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* 2. OFFICIAL LETTERHEAD BANNER */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs print:border-none print:shadow-none print:p-0 print:mb-3 print:bg-transparent">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-red-600 to-blue-700 flex items-center justify-center text-white shadow-md p-2 shrink-0">
              {companySetting?.logoUrl ? (
                <img
                  src={companySetting.logoUrl}
                  alt="Company Logo"
                  className="max-h-full max-w-full object-contain"
                />
              ) : (
                <div className="text-center font-black tracking-tighter">
                  <div className="text-lg leading-none">TNT</div>
                  <div className="text-[9px] tracking-widest leading-none mt-0.5">PLC</div>
                </div>
              )}
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight font-serif">
                {companySetting?.companyNameEn || "TNT Construction and Trading"}
              </h2>
              <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                General Contractor &amp; Engineering Services
              </p>
              <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                +251-911-653-212 | info@tnt-constructions.com | Addis Ababa, Ethiopia | TIN:{" "}
                {companySetting?.tinNumber || "000000000"}
              </p>
            </div>
          </div>

          <div className="text-left sm:text-right border-t sm:border-t-0 sm:border-l border-slate-200 dark:border-slate-800 pt-3 sm:pt-0 sm:pl-4 space-y-0.5">
            <div className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wide">
              Official Engineering Cost Breakdown
            </div>
            <div className="text-[11px] text-slate-500 font-mono">
              Project:{" "}
              {targetProject ? (
                <Link
                  href={`/projects/${targetProject.id}`}
                  className="font-bold text-blue-600 dark:text-blue-400 hover:underline"
                >
                  [{targetProject.code}] {targetProject.name}
                </Link>
              ) : (
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {selectedProjectName || "All Projects Portfolio"}
                </span>
              )}
            </div>
            <div className="text-[11px] text-slate-500 font-mono">
              Date:{" "}
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {new Date().toLocaleDateString("en-US", {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}
              </span>
            </div>
            <div className="text-[11px] text-slate-500 font-mono">
              Matrix:{" "}
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {activePreset.toUpperCase()} ({summary.itemCount} Items)
              </span>
            </div>
            {(selectedCategory !== "All categories" || selectedStatus !== "All" || searchQuery) && (
              <div className="text-[10px] text-blue-700 dark:text-blue-400 font-mono font-semibold">
                Filters Applied: {[
                  selectedCategory !== "All categories" ? `Category: ${selectedCategory}` : null,
                  selectedStatus !== "All" ? `Status: ${selectedStatus}` : null,
                  searchQuery ? `Search: "${searchQuery}"` : null,
                ].filter(Boolean).join(" • ")}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 3. VIEW PRESETS & FILTERS CONTROL BAR */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-xs print:hidden space-y-4">
        {/* VIEW PRESET PILLS */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-1.5 text-xs font-semibold overflow-x-auto">
            <span className="text-slate-400 mr-2 text-[11px] uppercase tracking-wider">
              View Matrix:
            </span>
            <button
              onClick={() => setActivePreset("all")}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                activePreset === "all"
                  ? "bg-blue-600 text-white shadow-xs font-bold"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
              }`}
            >
              All 30 Columns
            </button>
            <button
              onClick={() => setActivePreset("labour")}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg transition-all ${
                activePreset === "labour"
                  ? "bg-sky-600 text-white shadow-xs font-bold"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
              }`}
            >
              <HardHat className="w-3.5 h-3.5" />
              <span>Labour Focus</span>
            </button>
            <button
              onClick={() => setActivePreset("material")}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg transition-all ${
                activePreset === "material"
                  ? "bg-amber-600 text-white shadow-xs font-bold"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
              }`}
            >
              <Package className="w-3.5 h-3.5" />
              <span>Material Focus</span>
            </button>
            <button
              onClick={() => setActivePreset("equipment")}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg transition-all ${
                activePreset === "equipment"
                  ? "bg-slate-700 text-white shadow-xs font-bold"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>Equipment Focus</span>
            </button>
            <button
              onClick={() => setActivePreset("summary")}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg transition-all ${
                activePreset === "summary"
                  ? "bg-slate-900 text-white shadow-xs font-bold"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
              }`}
            >
              <DollarSign className="w-3.5 h-3.5" />
              <span>Executive Financial P/L</span>
            </button>
          </div>

          <div className="text-[11px] text-slate-400 font-mono hidden md:block">
            Axolon ERP Smart Multi-Tier Matrix
          </div>
        </div>

        {/* CONTROLS ROW */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 items-center">
          {/* Project Dropdown */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Project
            </label>
            <select
              value={activeProjectId}
              onChange={(e) => handleProjectChange(e.target.value)}
              className="w-full text-xs font-medium bg-slate-50 dark:bg-slate-800/90 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <optgroup label="Active Projects">
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    [{p.code}] {p.name} {p.boqItemsCount !== undefined ? `(${p.boqItemsCount} items)` : ""}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Portfolio & Templates">
                <option value="all">All Projects Portfolio</option>
                <option value="demo">Demo Template (Sample Road Project)</option>
              </optgroup>
            </select>
          </div>

          {/* Category Dropdown */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Category
            </label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full text-xs font-medium bg-slate-50 dark:bg-slate-800/90 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="All categories">All categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.title}>
                  {cat.title}
                </option>
              ))}
            </select>
          </div>

          {/* Status Dropdown */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Status Filter
            </label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full text-xs font-medium bg-slate-50 dark:bg-slate-800/90 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="All">All</option>
              <option value="PROFIT">PROFIT</option>
              <option value="LOSS">LOSS</option>
            </select>
          </div>

          {/* Start Date */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              placeholder="dd/mm/yyyy"
              className="w-full text-xs font-medium bg-slate-50 dark:bg-slate-800/90 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* End Date */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              End Date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              placeholder="dd/mm/yyyy"
              className="w-full text-xs font-medium bg-slate-50 dark:bg-slate-800/90 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Filter Action Button */}
          <div className="pt-5">
            <button
              onClick={() => {}}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-600/20 transition-colors"
            >
              <Filter className="w-4 h-4" />
              <span>Apply Filters</span>
            </button>
          </div>
        </div>

        {/* Live Search & Summary Counters */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800/80">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search items, materials, labour, equipment..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span>
              Showing <strong>{summary.itemCount}</strong> items (<strong>{summary.profitCount}</strong> Profit,{" "}
              <strong>{summary.lossCount}</strong> Loss)
            </span>
            {(selectedCategory !== "All categories" ||
              selectedStatus !== "All" ||
              searchQuery ||
              startDate ||
              endDate) && (
              <button
                onClick={() => {
                  setSelectedCategory("All categories");
                  setSelectedStatus("All");
                  setSearchQuery("");
                  setStartDate("");
                  setEndDate("");
                }}
                className="text-blue-600 dark:text-blue-400 hover:underline font-semibold"
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 4. MASTER MULTI-TIER GROUPED TABLE */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-md overflow-hidden print:border-none print:shadow-none print:rounded-none print:overflow-visible print:w-full">
        <div className="overflow-x-auto print:overflow-visible print:w-full">
          <table className="w-full text-left border-collapse text-[11px] whitespace-nowrap print:whitespace-normal print:text-[8pt] print:w-full">
            {/* TIER 1 & TIER 2 HEADER */}
            <thead>
              {/* TIER 1 HEADER */}
              <tr className="text-white text-center font-bold uppercase tracking-wider select-none">
                {/* 10 BASE BOQ COLUMNS */}
                <th
                  colSpan={10}
                  className="bg-blue-700 dark:bg-blue-800 py-2.5 px-3 border-r border-blue-600 text-left text-xs"
                >
                  Bill of Quantities (BOQ) Metadata &amp; Contract Revenue
                </th>

                {/* LABOUR (5 cols) */}
                {showLabour && (
                  <th
                    colSpan={5}
                    className="bg-sky-600 dark:bg-sky-700 py-2.5 px-3 border-r border-sky-500 text-xs"
                  >
                    LABOUR
                  </th>
                )}

                {/* MATERIAL (4 cols) */}
                {showMaterial && (
                  <th
                    colSpan={4}
                    className="bg-amber-600 dark:bg-amber-700 py-2.5 px-3 border-r border-amber-500 text-xs"
                  >
                    MATERIAL
                  </th>
                )}

                {/* EQUIPMENT (6 cols) */}
                {showEquipment && (
                  <th
                    colSpan={6}
                    className="bg-slate-600 dark:bg-slate-700 py-2.5 px-3 border-r border-slate-500 text-xs"
                  >
                    EQUIPMENT
                  </th>
                )}

                {/* FINANCIAL SUMMARY (4 cols) */}
                {showSummary && (
                  <th
                    colSpan={4}
                    className="bg-slate-900 dark:bg-slate-950 py-2.5 px-3 text-xs"
                  >
                    FINANCIAL SUMMARY
                  </th>
                )}
              </tr>

              {/* TIER 2 HEADER */}
              <tr className="bg-blue-800 dark:bg-blue-900 text-white font-extrabold uppercase text-[10px] tracking-wider border-b border-slate-300 dark:border-slate-700">
                {/* Base BOQ (10) */}
                <th className="py-2 px-2 text-center border-r border-blue-700 w-10">Cat</th>
                <th className="py-2 px-2 text-center border-r border-blue-700 w-14">Item No.</th>
                <th className="py-2 px-3 text-left border-r border-blue-700 min-w-[280px]">
                  DESCRIPTION
                </th>
                <th className="py-2 px-2 text-center border-r border-blue-700 w-12">Unit</th>
                <th className="py-2 px-2 text-right border-r border-blue-700 w-16">Rate</th>
                <th className="py-2 px-2 text-right border-r border-blue-700 w-18">Qty</th>
                <th className="py-2 px-2.5 text-right border-r border-blue-700 w-24">REVENUE</th>
                <th className="py-2 px-2 text-center border-r border-blue-700 w-12">Dur</th>
                <th className="py-2 px-2 text-center border-r border-blue-700 w-20">Start</th>
                <th className="py-2 px-2 text-center border-r border-blue-700 w-20">End</th>

                {/* LABOUR (5) */}
                {showLabour && (
                  <>
                    <th className="bg-sky-700 py-2 px-2 text-left border-r border-sky-600 min-w-[130px]">
                      TRADE
                    </th>
                    <th className="bg-sky-700 py-2 px-2 text-right border-r border-sky-600 w-12">
                      NO.
                    </th>
                    <th className="bg-sky-700 py-2 px-2 text-right border-r border-sky-600 w-14">
                      HOURS
                    </th>
                    <th className="bg-sky-700 py-2 px-2 text-right border-r border-sky-600 w-16">
                      WAGE
                    </th>
                    <th className="bg-sky-700 py-2 px-2.5 text-right border-r border-sky-600 w-20">
                      AMOUNT
                    </th>
                  </>
                )}

                {/* MATERIAL (4) */}
                {showMaterial && (
                  <>
                    <th className="bg-amber-700 py-2 px-2 text-left border-r border-amber-600 min-w-[170px]">
                      Desc
                    </th>
                    <th className="bg-amber-700 py-2 px-2 text-center border-r border-amber-600 w-12">
                      Unit
                    </th>
                    <th className="bg-amber-700 py-2 px-2 text-right border-r border-amber-600 w-16">
                      QTY
                    </th>
                    <th className="bg-amber-700 py-2 px-2 text-right border-r border-amber-600 w-16">
                      RATE
                    </th>
                  </>
                )}

                {/* EQUIPMENT (6) */}
                {showEquipment && (
                  <>
                    <th className="bg-slate-700 py-2 px-2 text-left border-r border-slate-600 min-w-[140px]">
                      DESC
                    </th>
                    <th className="bg-slate-700 py-2 px-2 text-right border-r border-slate-600 w-12">
                      DAYS
                    </th>
                    <th className="bg-slate-700 py-2 px-2 text-center border-r border-slate-600 w-10">
                      NO.
                    </th>
                    <th className="bg-slate-700 py-2 px-2 text-right border-r border-slate-600 w-14">
                      HOURS
                    </th>
                    <th className="bg-slate-700 py-2 px-2 text-right border-r border-slate-600 w-16">
                      RATE
                    </th>
                    <th className="bg-slate-700 py-2 px-2.5 text-right border-r border-slate-600 w-20">
                      AMOUNT
                    </th>
                  </>
                )}

                {/* FINANCIAL SUMMARY (4) */}
                {showSummary && (
                  <>
                    <th className="bg-slate-900 py-2 px-2.5 text-right border-r border-slate-800 w-24">
                      TOTAL BUDGET
                    </th>
                    <th className="bg-slate-900 py-2 px-2.5 text-right border-r border-slate-800 w-24">
                      P/L
                    </th>
                    <th className="bg-slate-900 py-2 px-2 text-right border-r border-slate-800 w-14">
                      %
                    </th>
                    <th className="bg-slate-900 py-2 px-2 text-center w-20">STATUS</th>
                  </>
                )}
              </tr>
            </thead>

            {/* TABLE BODY */}
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredGroups.length === 0 && (
                <tr>
                  <td
                    colSpan={
                      10 +
                      (showLabour ? 5 : 0) +
                      (showMaterial ? 4 : 0) +
                      (showEquipment ? 6 : 0) +
                      (showSummary ? 4 : 0)
                    }
                    className="py-16 px-4 text-center text-slate-500"
                  >
                    <div className="max-w-md mx-auto space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 flex items-center justify-center mx-auto">
                        <Calculator className="w-6 h-6" />
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        No BOQ Rate Analysis Items Recorded
                      </h4>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        {targetProject
                          ? `Project "${targetProject.code} - ${targetProject.name}" currently has no BOQ line items with labor, material, and equipment resource breakdowns.`
                          : "No BOQ items match your active project or filter settings."}
                      </p>
                      {targetProject && (
                        <div className="pt-2 flex items-center justify-center gap-2">
                          <Link
                            href={`/boq-items/new?projectId=${targetProject.id}`}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-colors"
                          >
                            <Plus className="w-4 h-4" />
                            <span>Add First BOQ Item for {targetProject.code}</span>
                          </Link>
                          <Link
                            href={`/projects/${targetProject.id}`}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-medium hover:bg-slate-50 transition-colors"
                          >
                            <Building2 className="w-4 h-4" />
                            <span>Return to Project Hub</span>
                          </Link>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              )}
              {filteredGroups.map((group) => (
                <React.Fragment key={group.id}>
                  {/* CATEGORY BAND BANNER */}
                  <tr className="bg-slate-100 dark:bg-slate-800/90 font-bold border-t-2 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100">
                    <td
                      colSpan={
                        10 +
                        (showLabour ? 5 : 0) +
                        (showMaterial ? 4 : 0) +
                        (showEquipment ? 6 : 0) +
                        (showSummary ? 4 : 0)
                      }
                      className="py-2 px-4 text-xs tracking-wide"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Layers className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                          <span>{group.title}</span>
                        </div>
                        <div className="flex items-center gap-4 text-[11px] font-mono font-semibold text-slate-600 dark:text-slate-300">
                          <span>
                            Rev:{" "}
                            <strong className="text-slate-900 dark:text-white">
                              {group.totalRevenue.toLocaleString(undefined, {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}
                            </strong>
                          </span>
                          <span>|</span>
                          <span>
                            Bud:{" "}
                            <strong className="text-slate-900 dark:text-white">
                              {group.totalBudget.toLocaleString(undefined, {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}
                            </strong>
                          </span>
                          <span>|</span>
                          <span
                            className={
                              group.totalPl >= 0 ? "text-emerald-600" : "text-rose-600"
                            }
                          >
                            P/L:{" "}
                            {group.totalPl.toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}{" "}
                            ({group.marginPercent}%)
                          </span>
                        </div>
                      </div>
                    </td>
                  </tr>

                  {/* LINE ITEMS */}
                  {group.items.map((item, itemIdx) => {
                    const rowCount = Math.max(
                      1,
                      item.labour.length,
                      item.material.length,
                      item.equipment.length
                    );

                    return (
                      <React.Fragment key={item.id}>
                        {Array.from({ length: rowCount }).map((_, rIdx) => {
                          const l = item.labour[rIdx] || null;
                          const m = item.material[rIdx] || null;
                          const e = item.equipment[rIdx] || null;
                          const isFirstRow = rIdx === 0;

                          return (
                            <tr
                              key={`${item.id}-r${rIdx}`}
                              onClick={() => setSelectedItem(item)}
                              className={`group cursor-pointer transition-colors ${
                                isFirstRow
                                  ? itemIdx % 2 === 0
                                    ? "bg-white dark:bg-slate-900 hover:bg-blue-50/40 dark:hover:bg-slate-800/60"
                                    : "bg-slate-50/40 dark:bg-slate-900/40 hover:bg-blue-50/40 dark:hover:bg-slate-800/60"
                                  : "bg-white dark:bg-slate-900 hover:bg-blue-50/40 dark:hover:bg-slate-800/60"
                              } ${
                                rIdx === rowCount - 1
                                  ? "border-b border-slate-200 dark:border-slate-800"
                                  : "border-b border-slate-100 dark:border-slate-800/50"
                              }`}
                            >
                              {/* 1. Cat */}
                              <td className="py-1.5 px-2 text-center text-slate-500 font-mono">
                                {isFirstRow ? item.category || "-" : ""}
                              </td>

                              {/* 2. Item No. */}
                              <td className="py-1.5 px-2 text-center font-bold text-slate-800 dark:text-slate-200 font-mono">
                                {isFirstRow ? item.itemNo : ""}
                              </td>

                              {/* 3. DESCRIPTION */}
                              <td className="py-1.5 px-3 font-medium text-slate-900 dark:text-slate-100">
                                <div className="flex items-center justify-between">
                                  <span>{isFirstRow ? item.description : ""}</span>
                                  {isFirstRow && (
                                    <div className="hidden group-hover:flex items-center gap-1">
                                      <Link
                                        href={`/boq-items/${item.id}/edit`}
                                        onClick={(evt) => evt.stopPropagation()}
                                        className="p-1 text-slate-400 hover:text-emerald-600 rounded"
                                        title="Open in BOQ & Costing Resource Editor"
                                      >
                                        <Calculator className="w-3.5 h-3.5" />
                                      </Link>
                                      <button
                                        onClick={(evt) => {
                                          evt.stopPropagation();
                                          setEditingItem(item);
                                          setIsModalOpen(true);
                                        }}
                                        className="p-1 text-slate-400 hover:text-blue-600 rounded"
                                        title="Edit Item Modal"
                                      >
                                        <Edit className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        onClick={(evt) =>
                                          handleDeleteItem(item.id, evt)
                                        }
                                        className="p-1 text-slate-400 hover:text-rose-600 rounded"
                                        title="Delete Item"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </td>

                              {/* 4. Unit */}
                              <td className="py-1.5 px-2 text-center text-slate-600 dark:text-slate-400 font-mono">
                                {isFirstRow ? item.unit : ""}
                              </td>

                              {/* 5. Rate */}
                              <td className="py-1.5 px-2 text-right font-mono text-slate-700 dark:text-slate-300">
                                {isFirstRow
                                  ? item.rate.toLocaleString(undefined, {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2,
                                    })
                                  : ""}
                              </td>

                              {/* 6. Qty */}
                              <td className="py-1.5 px-2 text-right font-mono text-slate-700 dark:text-slate-300">
                                {isFirstRow
                                  ? item.qty.toLocaleString(undefined, {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2,
                                    })
                                  : ""}
                              </td>

                              {/* 7. REVENUE */}
                              <td className="py-1.5 px-2.5 text-right font-mono font-bold text-slate-900 dark:text-slate-100 bg-blue-50/30 dark:bg-blue-950/20">
                                {isFirstRow
                                  ? item.revenue.toLocaleString(undefined, {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2,
                                    })
                                  : ""}
                              </td>

                              {/* 8. Dur */}
                              <td className="py-1.5 px-2 text-center font-mono text-slate-500">
                                {isFirstRow ? item.duration ?? "-" : ""}
                              </td>

                              {/* 9. Start */}
                              <td className="py-1.5 px-2 text-center font-mono text-slate-500">
                                {isFirstRow ? item.startDate ?? "-" : ""}
                              </td>

                              {/* 10. End */}
                              <td className="py-1.5 px-2 text-center font-mono text-slate-500">
                                {isFirstRow ? item.endDate ?? "-" : ""}
                              </td>

                              {/* --- LABOUR (5 COLUMNS) --- */}
                              {showLabour && (
                                <>
                                  <td className="py-1.5 px-2 text-left text-slate-700 dark:text-slate-300 font-medium">
                                    {l ? l.trade : "-"}
                                  </td>
                                  <td className="py-1.5 px-2 text-right font-mono text-slate-600 dark:text-slate-400">
                                    {l && l.no !== null ? l.no.toFixed(1) : "-"}
                                  </td>
                                  <td className="py-1.5 px-2 text-right font-mono text-slate-600 dark:text-slate-400">
                                    {l && l.hours !== null
                                      ? l.hours.toLocaleString(undefined, {
                                          minimumFractionDigits: 1,
                                        })
                                      : "-"}
                                  </td>
                                  <td className="py-1.5 px-2 text-right font-mono text-slate-600 dark:text-slate-400">
                                    {l && l.wage !== null
                                      ? l.wage.toLocaleString(undefined, {
                                          minimumFractionDigits: 2,
                                        })
                                      : "-"}
                                  </td>
                                  <td className="py-1.5 px-2.5 text-right font-mono text-slate-800 dark:text-slate-200">
                                    {l && l.amount !== null
                                      ? l.amount.toLocaleString(undefined, {
                                          minimumFractionDigits: 2,
                                        })
                                      : "-"}
                                  </td>
                                </>
                              )}

                              {/* --- MATERIAL (4 COLUMNS) --- */}
                              {showMaterial && (
                                <>
                                  <td className="py-1.5 px-2 text-left text-slate-700 dark:text-slate-300 font-medium">
                                    {m ? m.desc : "-"}
                                  </td>
                                  <td className="py-1.5 px-2 text-center font-mono text-slate-500">
                                    {m ? m.unit ?? "-" : "-"}
                                  </td>
                                  <td className="py-1.5 px-2 text-right font-mono text-slate-600 dark:text-slate-400">
                                    {m && m.qty !== null
                                      ? m.qty.toLocaleString(undefined, {
                                          maximumFractionDigits: 2,
                                        })
                                      : "-"}
                                  </td>
                                  <td className="py-1.5 px-2 text-right font-mono text-slate-600 dark:text-slate-400">
                                    {m && m.rate !== null
                                      ? m.rate.toLocaleString(undefined, {
                                          minimumFractionDigits: 2,
                                        })
                                      : "-"}
                                  </td>
                                </>
                              )}

                              {/* --- EQUIPMENT (6 COLUMNS) --- */}
                              {showEquipment && (
                                <>
                                  <td className="py-1.5 px-2 text-left text-slate-700 dark:text-slate-300 font-medium">
                                    {e ? e.desc : "-"}
                                  </td>
                                  <td className="py-1.5 px-2 text-right font-mono text-slate-600 dark:text-slate-400">
                                    {e && e.days !== null
                                      ? e.days.toFixed(1)
                                      : "-"}
                                  </td>
                                  <td className="py-1.5 px-2 text-center font-mono text-slate-600 dark:text-slate-400">
                                    {e && e.no !== null ? e.no : "-"}
                                  </td>
                                  <td className="py-1.5 px-2 text-right font-mono text-slate-600 dark:text-slate-400">
                                    {e && e.hours !== null
                                      ? e.hours.toLocaleString(undefined, {
                                          minimumFractionDigits: 1,
                                        })
                                      : "-"}
                                  </td>
                                  <td className="py-1.5 px-2 text-right font-mono text-slate-600 dark:text-slate-400">
                                    {e && e.rate !== null
                                      ? e.rate.toLocaleString(undefined, {
                                          minimumFractionDigits: 2,
                                        })
                                      : "-"}
                                  </td>
                                  <td className="py-1.5 px-2.5 text-right font-mono text-slate-800 dark:text-slate-200">
                                    {e && e.amount !== null
                                      ? e.amount.toLocaleString(undefined, {
                                          minimumFractionDigits: 2,
                                        })
                                      : "-"}
                                  </td>
                                </>
                              )}

                              {/* --- FINANCIAL SUMMARY (4 COLUMNS) --- */}
                              {showSummary && (
                                <>
                                  <td className="py-1.5 px-2.5 text-right font-mono font-bold text-slate-900 dark:text-slate-100 bg-slate-100/50 dark:bg-slate-800/40">
                                    {isFirstRow
                                      ? item.totalBudget.toLocaleString(
                                          undefined,
                                          {
                                            minimumFractionDigits: 2,
                                            maximumFractionDigits: 2,
                                          }
                                        )
                                      : ""}
                                  </td>

                                  <td
                                    className={`py-1.5 px-2.5 text-right font-mono font-bold ${
                                      isFirstRow
                                        ? item.pl >= 0
                                          ? "text-emerald-600 dark:text-emerald-400"
                                          : "text-rose-600 dark:text-rose-400"
                                        : ""
                                    }`}
                                  >
                                    {isFirstRow
                                      ? item.pl.toLocaleString(undefined, {
                                          minimumFractionDigits: 2,
                                          maximumFractionDigits: 2,
                                        })
                                      : ""}
                                  </td>

                                  <td
                                    className={`py-1.5 px-2 text-right font-mono font-semibold ${
                                      isFirstRow
                                        ? item.pl >= 0
                                          ? "text-emerald-600 dark:text-emerald-400"
                                          : "text-rose-600 dark:text-rose-400"
                                        : ""
                                    }`}
                                  >
                                    {isFirstRow ? `${item.marginPercent}%` : ""}
                                  </td>

                                  <td className="py-1.5 px-2 text-center">
                                    {isFirstRow && (
                                      <span
                                        className={`inline-block px-2 py-0.5 text-[9px] font-black rounded-md tracking-wider ${
                                          item.status === "PROFIT"
                                            ? "bg-emerald-600 text-white"
                                            : "bg-rose-600 text-white"
                                        }`}
                                      >
                                        {item.status}
                                      </span>
                                    )}
                                  </td>
                                </>
                              )}
                            </tr>
                          );
                        })}
                      </React.Fragment>
                    );
                  })}
                </React.Fragment>
              ))}
            </tbody>

            {/* GRAND TOTAL ROW */}
            <tfoot>
              <tr className="bg-slate-900 dark:bg-black text-white font-black text-xs border-t-2 border-slate-700">
                <td colSpan={6} className="py-3 px-4 text-right tracking-wider uppercase font-sans">
                  GRAND TOTAL:
                </td>
                {/* GRAND TOTAL REVENUE */}
                <td className="py-3 px-2.5 text-right font-mono text-emerald-400 text-xs">
                  {summary.totalRevenue.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </td>
                {/* Middle span */}
                <td
                  colSpan={
                    3 +
                    (showLabour ? 5 : 0) +
                    (showMaterial ? 4 : 0) +
                    (showEquipment ? 6 : 0)
                  }
                  className="py-3 px-2 text-center text-slate-500 font-normal"
                >
                  TNT Master Cost Control • 30-Column Matrix Summary
                </td>
                {/* TOTAL BUDGET */}
                <td className="py-3 px-2.5 text-right font-mono text-slate-200 text-xs">
                  {summary.totalBudget.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </td>
                {/* P/L */}
                <td
                  className={`py-3 px-2.5 text-right font-mono text-xs ${
                    summary.totalPl >= 0 ? "text-emerald-400" : "text-rose-400"
                  }`}
                >
                  {summary.totalPl.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </td>
                {/* % */}
                <td className="py-3 px-2 text-right font-mono text-emerald-400 text-xs">
                  {summary.marginPercent}%
                </td>
                {/* STATUS BADGE */}
                <td className="py-3 px-2 text-center">
                  <span
                    className={`inline-block px-2.5 py-0.5 text-[9px] font-black rounded-md tracking-wider ${
                      summary.status === "PROFIT"
                        ? "bg-emerald-600 text-white"
                        : "bg-rose-600 text-white"
                    }`}
                  >
                    {summary.status}
                  </span>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* BOTTOM METRIC SUMMARY BANNER */}
        <div className="p-4 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-blue-500 shrink-0" />
            <span>
              Tip: Click on any row in the table to open the detailed Resource Cost Breakdown Drawer.
            </span>
          </div>
          <div className="font-mono text-[11px] text-slate-400">
            Generated by TNT Construction and Trading CMS • ISO 9001:2015 Compliant
          </div>
        </div>
      </div>

      {/* PRINTABLE AUTHORIZATION / SIGN-OFF BLOCK */}
      <div className="hidden print:grid grid-cols-3 gap-6 p-6 mt-4 border-t-2 border-slate-800 text-xs text-slate-900 break-inside-avoid">
        <div className="border border-slate-400 rounded p-4 space-y-4 bg-white">
          <div className="font-bold uppercase tracking-wider text-[10px] text-slate-700">Prepared By:</div>
          <div className="h-10 border-b border-dashed border-slate-400" />
          <div className="text-[11px] font-bold text-slate-900">Cost Engineering &amp; Estimation Section</div>
          <div className="text-[10px] text-slate-600">Date: ____________________</div>
        </div>
        <div className="border border-slate-400 rounded p-4 space-y-4 bg-white">
          <div className="font-bold uppercase tracking-wider text-[10px] text-slate-700">Checked By:</div>
          <div className="h-10 border-b border-dashed border-slate-400" />
          <div className="text-[11px] font-bold text-slate-900">Commercial &amp; Contracts Administration Manager</div>
          <div className="text-[10px] text-slate-600">Date: ____________________</div>
        </div>
        <div className="border border-slate-400 rounded p-4 space-y-4 bg-white">
          <div className="font-bold uppercase tracking-wider text-[10px] text-slate-700">Approved By:</div>
          <div className="h-10 border-b border-dashed border-slate-400" />
          <div className="text-[11px] font-bold text-slate-900">General Manager / Project Director</div>
          <div className="text-[10px] text-slate-600">Seal &amp; Date: ____________________</div>
        </div>
      </div>

      {/* 5. SLIDE-OVER DRILLDOWN DRAWER */}
      {selectedItem && (
        <CostBreakdownDrawer
          item={selectedItem}
          onClose={() => setSelectedItem(null)}
        />
      )}

      {/* 6. INTAKE / EDIT MODAL */}
      <CostBreakdownModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingItem(null);
        }}
        onSave={handleSaveItem}
        initialItem={editingItem}
      />
    </div>
  );
}

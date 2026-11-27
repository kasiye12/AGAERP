"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  FileText,
  FileSpreadsheet,
  ArrowLeft,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Calendar,
  Layers,
  ArrowRight,
  ExternalLink,
  DollarSign,
  AlertTriangle,
  Award,
  CheckSquare,
  Truck,
  Warehouse,
  PackageCheck,
  ShoppingBag,
  Building,
  RotateCcw,
  Sparkles,
  ChevronRight,
  UserCheck,
  Printer,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  buildOF008RequisitionExcelXml,
  downloadStyledExcelFile,
  OF008RequisitionItem,
} from "@/lib/styledExcelExport";

export interface SerializedDossierItem {
  id: string;
  itemNo: number;
  materialCode: string;
  materialName: string;
  specifications: string | null;
  uom: string;
  quantityRequested: number;
  stockOnHand: number;
  approvedQuantity: number;
  estimatedUnitPrice: number;
  estimatedTotalPrice: number;
  poOrderedQuantity: number;
  grnReceivedQuantity: number;
}

export interface SerializedRequisitionDossier {
  id: string;
  requestNo: string;
  prNumber: string | null;
  requestDate: string;
  requestDateEth: string | null;
  projectId: string | null;
  projectCode: string;
  projectName: string;
  projectLocation: string | null;
  department: string;
  urgency: string;
  status: string;
  purpose: string | null;
  requestorName: string;
  requestorTitle: string | null;
  storekeeperName: string | null;
  approverName: string | null;
  approverTitle: string | null;

  // Equipment metadata (if MR-EQ)
  plateNumber?: string | null;
  modelNo?: string | null;
  chassisNo?: string | null;
  currentSmu?: number | null;

  items: SerializedDossierItem[];

  // Head Office Purchase Order
  poNumber: string | null;
  poDate: string | null;
  supplierName: string | null;
  supplierTin: string | null;
  poSubtotal: number;
  poVatAmount: number;
  poWhtAmount: number;
  poTotalAmount: number;
  poNetPayable: number;
  poStatus: string | null;
  deliveryTerms: string | null;

  // Model 22 GRN / SRV Receiving
  grnVoucherNo: string | null;
  grnDate: string | null;
  storeName: string | null;
  deliveryNoteNo: string | null;
  inspectionStatus: string | null;
  inspectedBy: string | null;
}

export function OF008ClientView({
  dossiers,
  projects,
}: {
  dossiers: SerializedRequisitionDossier[];
  projects: Array<{ id: string; name: string; code: string }>;
}) {
  const settings = useCompanySettings();
  const [selectedProjectId, setSelectedProjectId] = useState<string>("ALL");
  const [urgencyFilter, setUrgencyFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [selectedDossierId, setSelectedDossierId] = useState<string>(
    dossiers[0]?.id || ""
  );

  // Filtered list
  const filteredDossiers = useMemo(() => {
    return dossiers.filter((d) => {
      const matchProject =
        selectedProjectId === "ALL" || d.projectId === selectedProjectId;
      const matchUrgency =
        urgencyFilter === "ALL" ||
        d.urgency.toUpperCase() === urgencyFilter.toUpperCase();
      const matchStatus =
        statusFilter === "ALL" ||
        d.status.toUpperCase() === statusFilter.toUpperCase();
      const s = searchTerm.toLowerCase();
      const matchSearch =
        !s ||
        d.requestNo.toLowerCase().includes(s) ||
        (d.prNumber && d.prNumber.toLowerCase().includes(s)) ||
        d.projectName.toLowerCase().includes(s) ||
        d.requestorName.toLowerCase().includes(s) ||
        (d.poNumber && d.poNumber.toLowerCase().includes(s)) ||
        (d.supplierName && d.supplierName.toLowerCase().includes(s)) ||
        d.items.some(
          (i) =>
            i.materialName.toLowerCase().includes(s) ||
            i.materialCode.toLowerCase().includes(s)
        );

      return matchProject && matchUrgency && matchStatus && matchSearch;
    });
  }, [dossiers, selectedProjectId, urgencyFilter, statusFilter, searchTerm]);

  // Active Selected Dossier
  const activeDossier = useMemo(() => {
    return (
      filteredDossiers.find((d) => d.id === selectedDossierId) ||
      filteredDossiers[0] ||
      null
    );
  }, [filteredDossiers, selectedDossierId]);

  // Aggregate Metrics across all dossiers
  const stats = useMemo(() => {
    const totalDossiers = dossiers.length;
    const totalItems = dossiers.reduce((acc, d) => acc + d.items.length, 0);
    const totalEstCost = dossiers.reduce(
      (acc, d) =>
        acc +
        d.items.reduce(
          (iAcc, item) =>
            iAcc +
            (item.estimatedTotalPrice ||
              item.quantityRequested * item.estimatedUnitPrice),
          0
        ),
      0
    );
    const withPo = dossiers.filter((d) => Boolean(d.poNumber)).length;
    const withGrn = dossiers.filter((d) => Boolean(d.grnVoucherNo)).length;

    return { totalDossiers, totalItems, totalEstCost, withPo, withGrn };
  }, [dossiers]);

  // Export to Excel
  const handleExportExcel = () => {
    const exportItems: OF008RequisitionItem[] = filteredDossiers.map((d) => ({
      id: d.id,
      requestNo: d.requestNo,
      prNumber: d.prNumber,
      requestDate: d.requestDate,
      requestDateEth: d.requestDateEth,
      projectCode: d.projectCode,
      projectName: d.projectName,
      projectLocation: d.projectLocation,
      department: d.department,
      urgency: d.urgency,
      status: d.status,
      purpose: d.purpose,
      requestorName: d.requestorName,
      requestorTitle: d.requestorTitle,
      storekeeperName: d.storekeeperName,
      approverName: d.approverName,
      approverTitle: d.approverTitle,
      plateNumber: d.plateNumber,
      modelNo: d.modelNo,
      chassisNo: d.chassisNo,
      currentSmu: d.currentSmu,
      items: d.items.map((i) => ({
        itemNo: i.itemNo,
        materialCode: i.materialCode,
        materialName: i.materialName,
        specifications: i.specifications,
        uom: i.uom,
        quantityRequested: i.quantityRequested,
        stockOnHand: i.stockOnHand,
        approvedQuantity: i.approvedQuantity,
        estimatedUnitPrice: i.estimatedUnitPrice,
        estimatedTotalPrice: i.estimatedTotalPrice,
        poOrderedQuantity: i.poOrderedQuantity,
        grnReceivedQuantity: i.grnReceivedQuantity,
      })),
      poNumber: d.poNumber,
      poDate: d.poDate,
      supplierName: d.supplierName,
      supplierTin: d.supplierTin,
      poSubtotal: d.poSubtotal,
      poVatAmount: d.poVatAmount,
      poWhtAmount: d.poWhtAmount,
      poTotalAmount: d.poTotalAmount,
      poNetPayable: d.poNetPayable,
      poStatus: d.poStatus,
      deliveryTerms: d.deliveryTerms,
      grnVoucherNo: d.grnVoucherNo,
      grnDate: d.grnDate,
      storeName: d.storeName,
      deliveryNoteNo: d.deliveryNoteNo,
      inspectionStatus: d.inspectionStatus,
      inspectedBy: d.inspectedBy,
    }));

    const xml = buildOF008RequisitionExcelXml(exportItems, {
      companyNameAm: settings.companyNameAm,
      companyNameEn: settings.companyNameEn,
    });
    const filename = `OF008_Material_Requisitions_GRN_${new Date().toISOString().split("T")[0]}`;
    downloadStyledExcelFile(xml, filename);
  };

  return (
    <div className="space-y-6">
      {/* Top Controls & Navigation (Hidden on print) */}
      <div className="print:hidden space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div>
            <div className="flex items-center gap-2">
              <Link
                href="/materials/requests"
                className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Requisitions
              </Link>
              <span className="text-slate-300 dark:text-slate-700">&bull;</span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                FORM OF/AGA/MAT/008 • ISSUE 01 / REV 02
              </span>
            </div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white mt-1">
              Site Material Purchase Requisition to GRN Dossier
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              የሳይት ዕቃ ግዢ መጠየቂያ፣ የመጋዘን ክምችት ማረጋገጫ፣ የዋና መስሪያ ቤት ግዢ ማዘዣ (PO) እና ሞዴል 22 የዕቃ መቀበያ ሠነድ (MoWUD / PPA 2011 / ISO 9001:2015).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={handleExportExcel}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs sm:text-sm font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export Official Excel (.xls)</span>
            </button>
            <PrintButton />
          </div>
        </div>

        {/* Aggregate KPI Strip */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs font-semibold">
              <FileText className="w-4 h-4 text-emerald-600" />
              <span>Total Dossiers</span>
            </div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-1">
              {stats.totalDossiers}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Across active projects
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs font-semibold">
              <Layers className="w-4 h-4 text-blue-600" />
              <span>Line Items</span>
            </div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-1">
              {stats.totalItems}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              BoQ bill items tracked
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs font-semibold">
              <DollarSign className="w-4 h-4 text-emerald-600" />
              <span>Est. Total Value</span>
            </div>
            <div className="text-lg sm:text-xl font-black text-emerald-600 dark:text-emerald-400 mt-1 font-mono">
              {stats.totalEstCost.toLocaleString("en-US", {
                minimumFractionDigits: 0,
                maximumFractionDigits: 0,
              })}{" "}
              <span className="text-xs">ETB</span>
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Budgeted material cost
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs font-semibold">
              <ShoppingBag className="w-4 h-4 text-amber-600" />
              <span>PO Generated</span>
            </div>
            <div className="text-xl sm:text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">
              {stats.withPo}{" "}
              <span className="text-xs font-normal text-slate-500">
                / {stats.totalDossiers}
              </span>
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Head office orders issued
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs font-semibold">
              <PackageCheck className="w-4 h-4 text-emerald-600" />
              <span>Model 22 GRNs</span>
            </div>
            <div className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
              {stats.withGrn}{" "}
              <span className="text-xs font-normal text-slate-500">
                / {stats.totalDossiers}
              </span>
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Goods received & QA verified
            </div>
          </div>
        </div>

        {/* Filter Toolbar & Requisition Selector */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search requisition #, PR #, project, material, PO, supplier..."
                className="w-full pl-9 pr-3.5 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="px-3 py-2 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              >
                <option value="ALL">All Projects ({projects.length})</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} - {p.name}
                  </option>
                ))}
              </select>

              <select
                value={urgencyFilter}
                onChange={(e) => setUrgencyFilter(e.target.value)}
                className="px-3 py-2 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              >
                <option value="ALL">All Urgencies</option>
                <option value="NORMAL">Normal</option>
                <option value="HIGH">High Priority</option>
                <option value="EMERGENCY">Emergency (Critical Path)</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              >
                <option value="ALL">All Statuses</option>
                <option value="PENDING">Pending</option>
                <option value="APPROVED">Approved</option>
                <option value="RFQ_GENERATED">RFQ Generated</option>
                <option value="PO_ISSUED">PO Issued</option>
                <option value="COMPLETED">Completed</option>
              </select>
            </div>
          </div>

          {/* Quick Selector Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-1 text-xs">
            <span className="text-slate-400 font-semibold uppercase text-[10px] shrink-0">
              Active Requisitions:
            </span>
            {filteredDossiers.slice(0, 10).map((d) => (
              <button
                key={d.id}
                onClick={() => setSelectedDossierId(d.id)}
                className={`px-3 py-1.5 rounded-lg font-mono text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  activeDossier?.id === d.id
                    ? "bg-emerald-700 text-white shadow-xs"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                {d.requestNo}{" "}
                <span className="text-[10px] font-sans opacity-80">
                  ({d.items.length} items)
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* =========================================================================
          OFFICIAL FORM OF/AGA/MAT/008 DOSSIER VIEW
          ========================================================================= */}
      {activeDossier ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6 print:border-none print:p-0 print:shadow-none">
          {/* ISO Standard 3-Column Header */}
          <div className="border-2 border-emerald-800 rounded-xl overflow-hidden">
            <div className="grid grid-cols-1 md:grid-cols-12 bg-emerald-800 text-white divide-y md:divide-y-0 md:divide-x divide-emerald-700">
              {/* Left Column: Organization & Logo */}
              <div className="md:col-span-4 p-4 flex items-center gap-3.5">
                <div className="p-1 bg-white rounded-lg shrink-0">
                  <CompanyLogo size="lg" variant="rounded" />
                </div>
                <div>
                  <div className="font-extrabold text-sm sm:text-base tracking-tight leading-tight">
                    {settings.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ"}
                  </div>
                  <div className="font-bold text-xs tracking-wider text-emerald-200">
                    {settings.companyNameEn || "TNT CONSTRUCTION & TRADING"}
                  </div>
                  <div className="text-[10px] text-emerald-300 mt-1 uppercase font-semibold">
                    Materials Management &amp; Procurement Directorate
                  </div>
                </div>
              </div>

              {/* Center Column: Official Title */}
              <div className="md:col-span-5 p-4 flex flex-col justify-center text-center">
                <span className="text-[11px] font-extrabold text-emerald-200 tracking-wider uppercase">
                  Enterprise P2P Supply Chain Dossier
                </span>
                <h2 className="text-base sm:text-lg font-black tracking-tight mt-0.5">
                  SITE MATERIAL PURCHASE REQUISITION TO GRN
                </h2>
                <div className="text-xs text-emerald-100 font-medium">
                  የሳይት ዕቃ ግዢ መጠየቂያ፣ ማዘዣና ሞዴል 22 የዕቃ መቀበያ ሠነድ
                </div>
                <div className="text-[10px] text-emerald-300 mt-1 font-mono">
                  MoWUD Standard • Public Procurement Authority (PPA 2011) • ISO 9001:2015
                </div>
              </div>

              {/* Right Column: ISO Form Metadata */}
              <div className="md:col-span-3 p-3.5 flex flex-col justify-center text-xs bg-emerald-900/60 font-mono space-y-1">
                <div className="flex justify-between border-b border-emerald-700/60 pb-1">
                  <span className="text-emerald-300 font-sans">Form Ref:</span>
                  <span className="font-bold">OF/AGA/MAT/008</span>
                </div>
                <div className="flex justify-between border-b border-emerald-700/60 pb-1">
                  <span className="text-emerald-300 font-sans">Issue №:</span>
                  <span>01</span>
                </div>
                <div className="flex justify-between border-b border-emerald-700/60 pb-1">
                  <span className="text-emerald-300 font-sans">Revision №:</span>
                  <span>02 (Nov 2026)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-emerald-300 font-sans">Effective Date:</span>
                  <span>27/11/2026</span>
                </div>
              </div>
            </div>
          </div>

          {/* 5-STAGE ENTERPRISE P2P LIFECYCLE STEPPER */}
          <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-3">
              5-Stage P2P Procurement &amp; Inventory Pipeline Traceability
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
              {/* Stage 1 */}
              <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border-2 border-emerald-500 shadow-xs">
                <div className="flex items-center justify-between text-xs font-bold text-emerald-700 dark:text-emerald-400">
                  <span>1. Site Requisition</span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                <div className="font-mono text-xs font-bold text-slate-900 dark:text-white mt-1">
                  {activeDossier.requestNo}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  Requested by Site
                </div>
              </div>

              {/* Stage 2 */}
              <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border-2 border-emerald-500 shadow-xs">
                <div className="flex items-center justify-between text-xs font-bold text-emerald-700 dark:text-emerald-400">
                  <span>2. Storekeeper Check</span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                <div className="font-mono text-xs font-bold text-slate-900 dark:text-white mt-1">
                  SOH Audited
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  Bin Card Verified
                </div>
              </div>

              {/* Stage 3 */}
              <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border-2 border-emerald-500 shadow-xs">
                <div className="flex items-center justify-between text-xs font-bold text-emerald-700 dark:text-emerald-400">
                  <span>3. PM Authorization</span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                <div className="font-mono text-xs font-bold text-slate-900 dark:text-white mt-1">
                  {activeDossier.status}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  BoQ Budget Approved
                </div>
              </div>

              {/* Stage 4 */}
              <div
                className={`p-3 bg-white dark:bg-slate-900 rounded-lg border-2 shadow-xs ${
                  activeDossier.poNumber
                    ? "border-emerald-500"
                    : "border-slate-300 dark:border-slate-700 opacity-70"
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span
                    className={
                      activeDossier.poNumber
                        ? "text-emerald-700 dark:text-emerald-400"
                        : "text-slate-500"
                    }
                  >
                    4. Head Office PO
                  </span>
                  {activeDossier.poNumber ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                  )}
                </div>
                <div className="font-mono text-xs font-bold text-slate-900 dark:text-white mt-1">
                  {activeDossier.poNumber || "Pending Issuance"}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  Vendor Order Cross-Link
                </div>
              </div>

              {/* Stage 5 */}
              <div
                className={`p-3 bg-white dark:bg-slate-900 rounded-lg border-2 shadow-xs ${
                  activeDossier.grnVoucherNo
                    ? "border-emerald-500"
                    : "border-slate-300 dark:border-slate-700 opacity-70"
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span
                    className={
                      activeDossier.grnVoucherNo
                        ? "text-emerald-700 dark:text-emerald-400"
                        : "text-slate-500"
                    }
                  >
                    5. Model 22 GRN
                  </span>
                  {activeDossier.grnVoucherNo ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                  )}
                </div>
                <div className="font-mono text-xs font-bold text-slate-900 dark:text-white mt-1">
                  {activeDossier.grnVoucherNo || "Awaiting Receiving"}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  QA Inspection &amp; Stock Ledger
                </div>
              </div>
            </div>
          </div>

          {/* STAGE 1: REQUISITION PROFILE & METADATA */}
          <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
            <div className="bg-emerald-700 text-white px-4 py-2 font-bold text-xs uppercase tracking-wider flex items-center justify-between">
              <span>Stage 1 &bull; Requisition Profile &amp; Project Metadata (የመጠየቂያ ዝርዝር መረጃ)</span>
              <span className="font-mono text-[11px] bg-emerald-900 px-2 py-0.5 rounded">
                Ref: {activeDossier.requestNo}
              </span>
            </div>
            <div className="p-4 grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
              <div>
                <span className="text-slate-500 font-medium">Project Name &amp; Code:</span>
                <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                  {activeDossier.projectName}
                </div>
                <div className="font-mono text-[11px] text-emerald-600 font-semibold">
                  {activeDossier.projectCode}
                </div>
              </div>

              <div>
                <span className="text-slate-500 font-medium">Site Location:</span>
                <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                  {activeDossier.projectLocation || "Main Project Site"}
                </div>
                <div className="text-slate-400 text-[11px]">
                  Dept: {activeDossier.department}
                </div>
              </div>

              <div>
                <span className="text-slate-500 font-medium">Requisition Date:</span>
                <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                  {formatDeterministicDate(activeDossier.requestDate)}
                </div>
                {activeDossier.requestDateEth && (
                  <div className="text-emerald-700 dark:text-emerald-400 font-medium text-[11px]">
                    {activeDossier.requestDateEth}
                  </div>
                )}
              </div>

              <div>
                <span className="text-slate-500 font-medium">Urgency Priority:</span>
                <div className="mt-0.5">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                      activeDossier.urgency === "EMERGENCY"
                        ? "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300"
                        : activeDossier.urgency === "HIGH"
                        ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                        : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                    }`}
                  >
                    {activeDossier.urgency}
                  </span>
                </div>
              </div>

              {activeDossier.plateNumber && (
                <div className="col-span-1 md:col-span-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg p-3 grid grid-cols-1 md:grid-cols-3 gap-2">
                  <div>
                    <span className="text-amber-800 dark:text-amber-300 font-semibold">
                      Equipment Plate / Asset Tag:
                    </span>
                    <div className="font-mono font-bold text-slate-900 dark:text-white">
                      {activeDossier.plateNumber}
                    </div>
                  </div>
                  <div>
                    <span className="text-amber-800 dark:text-amber-300 font-semibold">
                      Model / Chassis №:
                    </span>
                    <div className="font-bold text-slate-900 dark:text-white">
                      {activeDossier.modelNo || "N/A"}{" "}
                      {activeDossier.chassisNo && `[Chassis: ${activeDossier.chassisNo}]`}
                    </div>
                  </div>
                  <div>
                    <span className="text-amber-800 dark:text-amber-300 font-semibold">
                      Current SMU / Odometer:
                    </span>
                    <div className="font-mono font-bold text-slate-900 dark:text-white">
                      {activeDossier.currentSmu
                        ? `${activeDossier.currentSmu.toFixed(1)} Hrs / Km`
                        : "N/A"}
                    </div>
                  </div>
                </div>
              )}

              {activeDossier.purpose && (
                <div className="col-span-1 md:col-span-4">
                  <span className="text-slate-500 font-medium">
                    Purpose &amp; Work Section Description:
                  </span>
                  <p className="font-medium text-slate-800 dark:text-slate-200 mt-0.5 bg-slate-50 dark:bg-slate-800 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700">
                    {activeDossier.purpose}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* MATERIALS BREAKDOWN TABLE */}
          <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
            <div className="bg-emerald-800 text-white px-4 py-2 font-bold text-xs uppercase tracking-wider flex items-center justify-between">
              <span>
                Stages 2 &amp; 3 &bull; Material Specifications, Storekeeper Stock Audit &amp; Authorization
              </span>
              <span className="text-[11px] text-emerald-200">
                {activeDossier.items.length} items listed
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-emerald-50 dark:bg-emerald-950/60 text-emerald-950 dark:text-emerald-200 font-bold border-b border-emerald-200 dark:border-emerald-800">
                  <tr>
                    <th className="px-3 py-2.5 text-center w-10">№</th>
                    <th className="px-3 py-2.5 text-center w-24">Item Code</th>
                    <th className="px-4 py-2.5">Material Description &amp; Technical Specifications</th>
                    <th className="px-3 py-2.5 text-center w-16">UoM</th>
                    <th className="px-3 py-2.5 text-right w-20">Qty Req.</th>
                    <th className="px-3 py-2.5 text-right w-20">Stock On Hand</th>
                    <th className="px-3 py-2.5 text-right w-20">Qty to Buy</th>
                    <th className="px-3 py-2.5 text-right w-20">Appr. Qty</th>
                    <th className="px-3 py-2.5 text-right w-24">Est. Rate</th>
                    <th className="px-4 py-2.5 text-right w-28">Est. Total (ETB)</th>
                    <th className="px-3 py-2.5 text-right w-20">PO Qty</th>
                    <th className="px-3 py-2.5 text-right w-20">GRN Qty</th>
                    <th className="px-3 py-2.5 text-center w-24">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {activeDossier.items.map((item, idx) => {
                    const toBuy = Math.max(
                      0,
                      item.quantityRequested - item.stockOnHand
                    );
                    const itemTotal =
                      item.estimatedTotalPrice ||
                      item.approvedQuantity * item.estimatedUnitPrice;
                    const isFullyReceived =
                      item.grnReceivedQuantity >= item.approvedQuantity &&
                      item.approvedQuantity > 0;

                    return (
                      <tr
                        key={item.id}
                        className={
                          idx % 2 === 0
                            ? "bg-white dark:bg-slate-900"
                            : "bg-slate-50/60 dark:bg-slate-800/40"
                        }
                      >
                        <td className="px-3 py-3 text-center font-bold text-slate-500">
                          {item.itemNo || idx + 1}
                        </td>
                        <td className="px-3 py-3 font-mono font-bold text-center text-slate-800 dark:text-slate-200">
                          {item.materialCode}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {item.materialName}
                          </div>
                          {item.specifications && (
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                              {item.specifications}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-3 text-center font-medium text-slate-600 dark:text-slate-400">
                          {item.uom}
                        </td>
                        <td className="px-3 py-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                          {item.quantityRequested.toLocaleString()}
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                          {item.stockOnHand > 0
                            ? item.stockOnHand.toLocaleString()
                            : "-"}
                        </td>
                        <td className="px-3 py-3 text-right font-mono font-bold text-amber-600 dark:text-amber-400">
                          {toBuy.toLocaleString()}
                        </td>
                        <td className="px-3 py-3 text-right font-mono font-bold text-emerald-700 dark:text-emerald-300">
                          {item.approvedQuantity.toLocaleString()}
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-slate-600 dark:text-slate-400">
                          {item.estimatedUnitPrice > 0
                            ? item.estimatedUnitPrice.toLocaleString("en-US", {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })
                            : "-"}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                          {itemTotal > 0
                            ? itemTotal.toLocaleString("en-US", {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })
                            : "-"}
                        </td>
                        <td className="px-3 py-3 text-right font-mono font-medium text-blue-600 dark:text-blue-400">
                          {item.poOrderedQuantity > 0
                            ? item.poOrderedQuantity.toLocaleString()
                            : "-"}
                        </td>
                        <td className="px-3 py-3 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          {item.grnReceivedQuantity > 0
                            ? item.grnReceivedQuantity.toLocaleString()
                            : "-"}
                        </td>
                        <td className="px-3 py-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              isFullyReceived
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                : item.poOrderedQuantity > 0
                                ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                                : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                            }`}
                          >
                            {isFullyReceived
                              ? "RECEIVED"
                              : item.poOrderedQuantity > 0
                              ? "PO ISSUED"
                              : "PENDING"}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="bg-slate-100 dark:bg-slate-800 font-bold border-t-2 border-emerald-800">
                  <tr>
                    <td colSpan={4} className="px-4 py-3 text-right text-slate-700 dark:text-slate-300 uppercase">
                      Total Estimated Material Budget:
                    </td>
                    <td className="px-3 py-3 text-right font-mono">
                      {activeDossier.items
                        .reduce((a, b) => a + b.quantityRequested, 0)
                        .toLocaleString()}
                    </td>
                    <td colSpan={2} className="px-3 py-3 text-right">
                      -
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-emerald-700 dark:text-emerald-300">
                      {activeDossier.items
                        .reduce((a, b) => a + b.approvedQuantity, 0)
                        .toLocaleString()}
                    </td>
                    <td className="px-3 py-3 text-right">ETB</td>
                    <td className="px-4 py-3 text-right font-mono text-emerald-700 dark:text-emerald-300 text-sm">
                      {activeDossier.items
                        .reduce(
                          (a, b) =>
                            a +
                            (b.estimatedTotalPrice ||
                              b.approvedQuantity * b.estimatedUnitPrice),
                          0
                        )
                        .toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-blue-600">
                      {activeDossier.items
                        .reduce((a, b) => a + b.poOrderedQuantity, 0)
                        .toLocaleString()}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-emerald-600">
                      {activeDossier.items
                        .reduce((a, b) => a + b.grnReceivedQuantity, 0)
                        .toLocaleString()}
                    </td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* DOWNSTREAM STAGES 4 & 5: PO AND MODEL 22 GRN CARDS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Stage 4: Head Office Purchase Order */}
            <div className="border border-blue-200 dark:border-blue-800 rounded-xl overflow-hidden bg-blue-50/20 dark:bg-blue-950/20">
              <div className="bg-blue-700 text-white px-4 py-2 font-bold text-xs uppercase tracking-wider flex items-center justify-between">
                <span>Stage 4 &bull; Head Office Purchase Order (PO)</span>
                <span className="font-mono text-[11px] bg-blue-900 px-2 py-0.5 rounded">
                  {activeDossier.poNumber || "PENDING"}
                </span>
              </div>
              <div className="p-4 space-y-2.5 text-xs">
                <div className="flex justify-between border-b border-blue-100 dark:border-blue-900 pb-2">
                  <span className="text-slate-500">PO Number:</span>
                  <span className="font-mono font-bold text-blue-700 dark:text-blue-300">
                    {activeDossier.poNumber || "Pending Issuance"}
                  </span>
                </div>
                <div className="flex justify-between border-b border-blue-100 dark:border-blue-900 pb-2">
                  <span className="text-slate-500">Approved Vendor / Supplier:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {activeDossier.supplierName || "3-Way Commercial Bidding"}
                  </span>
                </div>
                <div className="flex justify-between border-b border-blue-100 dark:border-blue-900 pb-2">
                  <span className="text-slate-500">Supplier TIN Number:</span>
                  <span className="font-mono">{activeDossier.supplierTin || "N/A"}</span>
                </div>
                <div className="flex justify-between border-b border-blue-100 dark:border-blue-900 pb-2">
                  <span className="text-slate-500">PO Subtotal (Excl. Tax):</span>
                  <span className="font-mono">
                    {activeDossier.poSubtotal.toLocaleString("en-US", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}{" "}
                    ETB
                  </span>
                </div>
                <div className="flex justify-between border-b border-blue-100 dark:border-blue-900 pb-2">
                  <span className="text-slate-500">15% VAT &bull; 2% WHT:</span>
                  <span className="font-mono">
                    VAT: {activeDossier.poVatAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })} | WHT: {activeDossier.poWhtAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex justify-between pt-1">
                  <span className="text-slate-700 dark:text-slate-300 font-bold">
                    Net PO Payable:
                  </span>
                  <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 text-sm">
                    {(activeDossier.poNetPayable || activeDossier.poTotalAmount).toLocaleString("en-US", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}{" "}
                    ETB
                  </span>
                </div>
              </div>
            </div>

            {/* Stage 5: Model 22 GRN Receiving */}
            <div className="border border-emerald-200 dark:border-emerald-800 rounded-xl overflow-hidden bg-emerald-50/20 dark:bg-emerald-950/20">
              <div className="bg-emerald-700 text-white px-4 py-2 font-bold text-xs uppercase tracking-wider flex items-center justify-between">
                <span>Stage 5 &bull; Model 22 Goods Receiving Note (GRN)</span>
                <span className="font-mono text-[11px] bg-emerald-900 px-2 py-0.5 rounded">
                  {activeDossier.grnVoucherNo || "AWAITING"}
                </span>
              </div>
              <div className="p-4 space-y-2.5 text-xs">
                <div className="flex justify-between border-b border-emerald-100 dark:border-emerald-900 pb-2">
                  <span className="text-slate-500">Model 22 / GRN Voucher №:</span>
                  <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
                    {activeDossier.grnVoucherNo || "Awaiting Site Delivery"}
                  </span>
                </div>
                <div className="flex justify-between border-b border-emerald-100 dark:border-emerald-900 pb-2">
                  <span className="text-slate-500">Receiving Depot / Store:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {activeDossier.storeName || "Central / Site Warehouse"}
                  </span>
                </div>
                <div className="flex justify-between border-b border-emerald-100 dark:border-emerald-900 pb-2">
                  <span className="text-slate-500">Supplier Delivery Note / Waybill:</span>
                  <span className="font-mono">{activeDossier.deliveryNoteNo || "Waybill Pending"}</span>
                </div>
                <div className="flex justify-between border-b border-emerald-100 dark:border-emerald-900 pb-2">
                  <span className="text-slate-500">Material Lab QA &amp; Inspection:</span>
                  <span
                    className={`font-bold ${
                      activeDossier.inspectionStatus === "PASSED"
                        ? "text-emerald-700 dark:text-emerald-400"
                        : "text-amber-600 dark:text-amber-400"
                    }`}
                  >
                    {activeDossier.inspectionStatus || "PENDING QA CHECK"}
                  </span>
                </div>
                <div className="flex justify-between border-b border-emerald-100 dark:border-emerald-900 pb-2">
                  <span className="text-slate-500">Receiving Inspector / Committee:</span>
                  <span>{activeDossier.inspectedBy || "Site QA/QC Engineer & Storekeeper"}</span>
                </div>
                <div className="flex justify-between pt-1">
                  <span className="text-slate-700 dark:text-slate-300 font-bold">
                    Stock Ledger Sync:
                  </span>
                  <span className="font-bold text-emerald-700 dark:text-emerald-400">
                    BIN CARD &amp; LEDGER UPDATED (SIV/SRV SYNC)
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 4-TIER ENTERPRISE SIGN-OFF CERTIFICATION MATRIX */}
          <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
            <div className="bg-emerald-800 text-white px-4 py-2 font-bold text-xs uppercase tracking-wider">
              4-Tier Enterprise Requisition &amp; Receiving Verification Matrix (የባለስልጣናት ማረጋገጫና ፊርማ)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-700 bg-slate-50/50 dark:bg-slate-800/30">
              {/* Tier 1: Site Requestor */}
              <div className="p-4 space-y-2 text-xs">
                <div className="font-bold text-slate-800 dark:text-slate-200 uppercase text-[11px] flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>1. Site Requisitioner</span>
                </div>
                <div className="text-slate-600 dark:text-slate-400 text-[11px]">
                  <div><b>Name:</b> {activeDossier.requestorName}</div>
                  <div><b>Role:</b> {activeDossier.requestorTitle || "Site Requisition Engineer"}</div>
                  <div className="mt-4 pt-4 border-t border-dashed border-slate-300 dark:border-slate-700">
                    <b>Signature:</b> ____________________
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1">
                    Date: {formatDeterministicDate(activeDossier.requestDate)}
                  </div>
                </div>
              </div>

              {/* Tier 2: Storekeeper */}
              <div className="p-4 space-y-2 text-xs">
                <div className="font-bold text-slate-800 dark:text-slate-200 uppercase text-[11px] flex items-center gap-1.5">
                  <Warehouse className="w-3.5 h-3.5 text-emerald-600" />
                  <span>2. Storekeeper Check</span>
                </div>
                <div className="text-slate-600 dark:text-slate-400 text-[11px]">
                  <div><b>Name:</b> {activeDossier.storekeeperName || "Tigist Haile"}</div>
                  <div><b>Role:</b> Storekeeper / Bin Card Controller</div>
                  <div className="mt-4 pt-4 border-t border-dashed border-slate-300 dark:border-slate-700">
                    <b>Signature:</b> ____________________
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1">
                    Date: {formatDeterministicDate(activeDossier.requestDate)}
                  </div>
                </div>
              </div>

              {/* Tier 3: Project Manager */}
              <div className="p-4 space-y-2 text-xs">
                <div className="font-bold text-slate-800 dark:text-slate-200 uppercase text-[11px] flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>3. PM Authorization</span>
                </div>
                <div className="text-slate-600 dark:text-slate-400 text-[11px]">
                  <div><b>Name:</b> {activeDossier.approverName || "Abebe Kebede"}</div>
                  <div><b>Role:</b> {activeDossier.approverTitle || "Senior Project Manager"}</div>
                  <div className="mt-4 pt-4 border-t border-dashed border-slate-300 dark:border-slate-700">
                    <b>Signature:</b> ____________________
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1">
                    Status: <span className="text-emerald-600 font-bold">APPROVED</span>
                  </div>
                </div>
              </div>

              {/* Tier 4: HO Procurement & Receiving */}
              <div className="p-4 space-y-2 text-xs">
                <div className="font-bold text-slate-800 dark:text-slate-200 uppercase text-[11px] flex items-center gap-1.5">
                  <PackageCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>4. HO Procurement &amp; GRN</span>
                </div>
                <div className="text-slate-600 dark:text-slate-400 text-[11px]">
                  <div><b>Name:</b> Dawit Mengistu / Receiving Panel</div>
                  <div><b>Role:</b> Procurement Director &amp; QA Panel</div>
                  <div className="mt-4 pt-4 border-t border-dashed border-slate-300 dark:border-slate-700">
                    <b>Signature:</b> ____________________
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1">
                    GRN Ref: {activeDossier.grnVoucherNo || "Pending Receipt"}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer note */}
          <div className="text-[11px] text-slate-400 flex flex-col sm:flex-row justify-between items-center pt-2 border-t border-slate-100 dark:border-slate-800">
            <span>
              Form Ref: OF/AGA/MAT/008 &bull; Multi-Stage Site Material Purchase Requisition to Model 22 GRN Dossier
            </span>
            <span>
              TNT Construction &amp; Trading ERP &bull; Materials Management Directorate
            </span>
          </div>
        </div>
      ) : (
        <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
          <FileText className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
            No Requisitions Match Filters
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Try adjusting your project, urgency, or search criteria above.
          </p>
        </div>
      )}
    </div>
  );
}

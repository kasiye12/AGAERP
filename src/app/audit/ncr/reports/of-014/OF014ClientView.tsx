"use client";

import { useState, useMemo, useTransition } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ShieldAlert,
  ShieldCheck,
  ClipboardCheck,
  FileText,
  Scale,
  Search,
  Filter,
  ArrowLeft,
  FileSpreadsheet,
  ChevronRight,
  ExternalLink,
  Wrench,
  Check,
  Layers,
  MapPin,
  Calendar,
  X,
  Building,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { ApprovalStatusBadge } from "@/components/common/ApprovalStatusBadge";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  buildOF014NcrExcelXml,
  downloadStyledExcelFile,
  OF014NcrItem,
} from "@/lib/styledExcelExport";
import { resolveNonConformance } from "@/app/projects/quality/actions";

export interface SerializedNcrRecord {
  id: string;
  inspectionNo: string | null;
  formCode: string;
  docRef: string;
  issueNo: string;
  inspectionType: string;
  date: string;
  dateEth: string | null;
  inspector: string;
  result: string;
  remarks: string | null;
  rfiNumber: string | null;
  chainageLocation: string | null;
  structureElement: string | null;
  targetSpecification: string | null;
  measuredValue: number | null;
  slumpMm: number | null;
  sampleAgeDays: number | null;
  supervisingConsultant: string | null;
  consultantEngineerName: string | null;
  consultantApprovalDate: string | null;
  ncrIssued: boolean;
  ncrNumber: string | null;
  ncrResolution: string | null;
  qaQcManager: string;
  siteEngineer: string | null;
  projectId: string;
  project: {
    id: string;
    code: string;
    name: string;
    location: string | null;
  };
}

export function OF014ClientView({
  records,
  projectOptions,
}: {
  records: SerializedNcrRecord[];
  projectOptions: Array<{ id: string; code: string; name: string }>;
}) {
  const settings = useCompanySettings();
  const [selectedProjectId, setSelectedProjectId] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<"ALL" | "OPEN" | "RESOLVED">("ALL");
  const [selectedType, setSelectedType] = useState<string>("ALL");
  const [searchTerm, setSearchTerm] = useState<string>("");

  // Modal state for resolving an open NCR
  const [activeNcrForResolution, setActiveNcrForResolution] = useState<SerializedNcrRecord | null>(null);
  const [resolutionText, setResolutionText] = useState<string>("");
  const [consultantName, setConsultantName] = useState<string>("");
  const [retestOutcome, setRetestOutcome] = useState<string>("CONDITIONAL_PASS");
  const [isPending, startTransition] = useTransition();
  const [actionError, setActionError] = useState<string | null>(null);

  // Filtered dataset
  const filteredRecords = useMemo(() => {
    return records.filter((rec) => {
      if (selectedProjectId !== "ALL" && rec.projectId !== selectedProjectId) {
        return false;
      }
      const isResolved = rec.ncrResolution && rec.ncrResolution.trim().length > 0;
      if (selectedStatus === "OPEN" && isResolved) return false;
      if (selectedStatus === "RESOLVED" && !isResolved) return false;

      if (selectedType !== "ALL" && rec.inspectionType !== selectedType) {
        return false;
      }

      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchesNcr = rec.ncrNumber?.toLowerCase().includes(q);
        const matchesQc = rec.inspectionNo?.toLowerCase().includes(q);
        const matchesRfi = rec.rfiNumber?.toLowerCase().includes(q);
        const matchesStructure = rec.structureElement?.toLowerCase().includes(q);
        const matchesChainage = rec.chainageLocation?.toLowerCase().includes(q);
        const matchesProject = rec.project.name.toLowerCase().includes(q);
        const matchesConsultant = rec.supervisingConsultant?.toLowerCase().includes(q);
        return (
          matchesNcr ||
          matchesQc ||
          matchesRfi ||
          matchesStructure ||
          matchesChainage ||
          matchesProject ||
          matchesConsultant
        );
      }
      return true;
    });
  }, [records, selectedProjectId, selectedStatus, selectedType, searchTerm]);

  // High-level audit stats
  const totalCount = records.length;
  const openCount = records.filter((r) => !r.ncrResolution || r.ncrResolution.trim().length === 0).length;
  const resolvedCount = totalCount - openCount;
  const concreteFailures = records.filter((r) => r.inspectionType === "CONCRETE_CUBE").length;

  const handleExportExcel = () => {
    try {
      const excelItems: OF014NcrItem[] = filteredRecords.map((r) => ({
        id: r.id,
        ncrNumber: r.ncrNumber || r.inspectionNo || "NCR-GEN",
        inspectionNo: r.inspectionNo,
        formCode: r.formCode,
        rfiNumber: r.rfiNumber,
        date: r.date,
        dateEth: r.dateEth,
        projectName: r.project.name,
        projectCode: r.project.code,
        location: r.project.location || undefined,
        chainageLocation: r.chainageLocation,
        structureElement: r.structureElement,
        inspectionType: r.inspectionType,
        targetSpecification: r.targetSpecification,
        measuredValue: r.measuredValue,
        unit:
          r.inspectionType === "CONCRETE_CUBE"
            ? "MPa"
            : r.inspectionType === "COMPACTION_TEST"
            ? "% MDD"
            : r.inspectionType === "ASPHALT_MARSHALL"
            ? "kN"
            : "mm",
        result: r.result,
        severity: r.result === "FAIL" ? "CRITICAL" : "MAJOR",
        deficiencyDescription: r.remarks,
        rootCause:
          r.inspectionType === "CONCRETE_CUBE"
            ? "Excess site batching water addition or cement-to-water ratio deviation."
            : r.inspectionType === "COMPACTION_TEST"
            ? "Subbase moisture content below OMC; inadequate vibratory rolling passes."
            : "Rebar cover clearance deviation or placement tolerance variance.",
        capaRemedialAction: r.ncrResolution || undefined,
        capaPreventiveAction:
          "Enforce mandatory slump test verification at discharge and automatic batching plant calibration.",
        retestResult: r.ncrResolution
          ? `Verified & Rectified: ${r.ncrResolution}`
          : "Pending re-testing and consultant structural verification.",
        status: r.ncrResolution ? "RESOLVED" : "OPEN",
        supervisingConsultant: r.supervisingConsultant,
        consultantEngineerName: r.consultantEngineerName,
        inspector: r.inspector,
        qaQcManager: r.qaQcManager,
        siteEngineer: r.siteEngineer,
      }));

      const activeProjectName =
        selectedProjectId === "ALL"
          ? "ALL PROJECTS"
          : projectOptions.find((p) => p.id === selectedProjectId)?.name || "PROJECT";

      const xml = buildOF014NcrExcelXml({
        records: excelItems,
        companySettings: settings,
        projectFilter: activeProjectName,
      });

      const filename = `OF_AGA_QAD_014_NCR_Register_${new Date().toISOString().slice(0, 10)}.xls`;
      downloadStyledExcelFile(xml, filename);
    } catch (err) {
      console.error("Failed to export NCR Excel file:", err);
      alert("Failed to export official OF-014 Excel document.");
    }
  };

  const handleOpenResolveModal = (rec: SerializedNcrRecord) => {
    setActiveNcrForResolution(rec);
    setResolutionText(rec.ncrResolution || "");
    setConsultantName(rec.consultantEngineerName || "Resident Materials Engineer");
    setRetestOutcome(rec.result === "FAIL" ? "CONDITIONAL_PASS" : rec.result);
    setActionError(null);
  };

  const handleSubmitResolution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeNcrForResolution || !resolutionText.trim()) return;

    startTransition(async () => {
      const formData = new FormData();
      formData.set("id", activeNcrForResolution.id);
      formData.set("ncrResolution", resolutionText.trim());
      formData.set("consultantEngineerName", consultantName.trim());
      formData.set("result", retestOutcome);

      const res = await resolveNonConformance(formData);
      if (res.success) {
        setActiveNcrForResolution(null);
        window.location.reload();
      } else {
        setActionError(res.error || "Failed to update NCR resolution.");
      }
    });
  };

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100 p-4 sm:p-6 print:p-0 print:bg-white print:text-black">
      {/* Top Action Nav Bar */}
      <div className="max-w-6xl mx-auto mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex items-center gap-3">
          <Link
            href="/audit"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Technical Audit
          </Link>
          <span className="text-slate-300 dark:text-slate-700">|</span>
          <Link
            href="/projects/quality"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
          >
            <Scale className="w-4 h-4" />
            Site Quality Engine
          </Link>
          <span className="text-slate-300 dark:text-slate-700">|</span>
          <Link
            href="/projects/quality/reports/of-071"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-sky-600 dark:hover:text-sky-400 transition-colors"
          >
            <ClipboardCheck className="w-4 h-4" />
            OF-071 Lab Dossier
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs rounded-lg shadow-xs transition-colors cursor-pointer"
            title="Export official OF/AGA/QAD/014 Excel document with ISO letterhead, CAPA breakdown, and print settings"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Export Designed Excel</span>
          </button>
          <PrintButton
            label="Print Official OF-014 Vouchers"
            className="bg-red-700 hover:bg-red-800 text-white font-semibold text-xs px-4 py-2 rounded-lg shadow-xs cursor-pointer"
          />
        </div>
      </div>

      {/* Main Document Canvas */}
      <div className="max-w-6xl mx-auto bg-white text-black p-6 sm:p-8 rounded-lg shadow-lg border border-slate-200 print:border-none print:shadow-none print:p-0 print:max-w-none space-y-6">
        
        {/* ISO 3-Column Header */}
        <div className="border-2 border-black flex flex-col sm:flex-row divide-y-2 sm:divide-y-0 sm:divide-x-2 divide-black">
          {/* Logo / Company Emblem */}
          <div className="p-3 w-full sm:w-44 flex flex-col items-center justify-center text-center bg-slate-50 shrink-0">
            <CompanyLogo size={52} className="mb-1.5 shadow-xs" />
            <div className="font-extrabold text-[11px] tracking-wider text-slate-900 leading-tight">
              {settings.companyNameEn || "TNT CONSTRUCTION & TRADING"}
            </div>
            <div className="text-[9px] text-slate-600 font-semibold mt-0.5">
              QA &amp; Technical Audit Directorate
            </div>
          </div>

          {/* Bilingual Corporate Document Header */}
          <div className="flex-1 p-3 text-center flex flex-col justify-center">
            <div className="text-lg sm:text-xl font-bold font-serif text-black leading-snug">
              {settings.companyNameAm || "ቲኤንቲ ኮንስትራክሽንና ንግድ ሥራዎች"}
            </div>
            <div className="text-xs sm:text-sm font-bold text-black tracking-wide uppercase">
              {settings.companyNameEn || "TNT CONSTRUCTION & TRADING"}
            </div>
            <div className="text-base sm:text-lg font-extrabold uppercase tracking-wider text-red-950 mt-1 border-t border-b border-black/30 py-0.5">
              የጥራት ጉድለት እና ማስተካከያ እርምጃ ሪፖርት • Non-Conformance Report (NCR)
            </div>
            <div className="text-[11px] font-semibold text-slate-700 mt-0.5">
              Form NCR-01 • Corrective &amp; Preventive Action Request (CAPA) • ISO 9001:2015 § 8.7 &amp; § 10.2
            </div>
          </div>

          {/* Document Reference Block */}
          <div className="w-full sm:w-56 flex flex-col justify-between text-xs divide-y divide-black/60 shrink-0">
            <div className="p-2">
              <span className="text-[10px] text-slate-600 font-bold uppercase block">Document №:</span>
              <span className="font-mono font-extrabold text-sm text-black">OF/AGA/QAD/014</span>
            </div>
            <div className="p-2 flex justify-between bg-slate-50">
              <div>
                <span className="text-[10px] text-slate-600 font-bold uppercase block">Issue №:</span>
                <span className="font-mono font-bold text-xs text-black">1</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-600 font-bold uppercase block">Standard:</span>
                <span className="font-bold text-[10px] text-black">ERA / ISO 9001</span>
              </div>
            </div>
            <div className="p-2 bg-red-50/70 border-t border-black">
              <span className="text-[9px] text-red-800 font-bold uppercase block">Audit Protocol:</span>
              <span className="font-mono font-black text-[10px] text-red-950">
                CONTROLLED DEFECT RECTIFICATION
              </span>
            </div>
          </div>
        </div>

        {/* Executive Audit KPI Matrix (Hidden in Print) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 print:hidden">
          <div className="p-3 rounded-lg border border-black/20 bg-slate-50">
            <span className="text-[10px] uppercase font-bold text-slate-600 block">Total Logged NCRs</span>
            <span className="text-xl font-mono font-extrabold text-slate-900">{totalCount} Vouchers</span>
          </div>
          <div className="p-3 rounded-lg border border-red-300 bg-red-50">
            <span className="text-[10px] uppercase font-bold text-red-800 block">Active Open Deficiencies</span>
            <span className="text-xl font-mono font-extrabold text-red-900">{openCount} Unresolved</span>
          </div>
          <div className="p-3 rounded-lg border border-emerald-300 bg-emerald-50">
            <span className="text-[10px] uppercase font-bold text-emerald-800 block">Verified &amp; Closed</span>
            <span className="text-xl font-mono font-extrabold text-emerald-900">{resolvedCount} Rectified</span>
          </div>
          <div className="p-3 rounded-lg border border-indigo-200 bg-indigo-50">
            <span className="text-[10px] uppercase font-bold text-indigo-800 block">Concrete &amp; Compaction</span>
            <span className="text-xl font-mono font-extrabold text-indigo-950">{concreteFailures} Tested</span>
          </div>
        </div>

        {/* Filter Controls (Hidden in Print) */}
        <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-300 flex flex-wrap items-center justify-between gap-3 text-xs print:hidden">
          <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[280px]">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search NCR No, RFI, Chainage, Structure, Consultant..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 rounded-md border border-slate-300 bg-white text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <span className="font-bold text-slate-700">Project:</span>
              <select
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="px-2.5 py-1.5 rounded-md border border-slate-300 bg-white font-medium text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
              >
                <option value="ALL">All Active Projects ({projectOptions.length})</option>
                {projectOptions.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.code})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="font-bold text-slate-700">Status:</span>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value as any)}
                className="px-2.5 py-1.5 rounded-md border border-slate-300 bg-white font-medium text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
              >
                <option value="ALL">All Statuses</option>
                <option value="OPEN">Open / Active Deficiencies</option>
                <option value="RESOLVED">Verified &amp; Closed</option>
              </select>
            </div>
          </div>

          <div className="text-[11px] font-semibold text-slate-600">
            Showing <strong className="text-black">{filteredRecords.length}</strong> of {totalCount} records
          </div>
        </div>

        {/* NCR Records Dossiers */}
        {filteredRecords.length === 0 ? (
          <div className="p-12 text-center border-2 border-dashed border-slate-300 rounded-lg">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-2" />
            <h3 className="font-bold text-base text-slate-800">No Non-Conformance Records Found</h3>
            <p className="text-xs text-slate-500 mt-1">
              No active or closed non-conformance reports match the current filter selection.
            </p>
          </div>
        ) : (
          <div className="space-y-8">
            {filteredRecords.map((ncr, index) => {
              const isResolved = ncr.ncrResolution && ncr.ncrResolution.trim().length > 0;
              const formattedDate = formatDeterministicDate(ncr.date);

              return (
                <div
                  key={ncr.id}
                  className="border-2 border-black p-4 sm:p-6 space-y-4 rounded-none bg-white break-inside-avoid shadow-xs"
                >
                  {/* Voucher Header Banner */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-black pb-2 bg-slate-50 p-2">
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-black text-base text-red-950 uppercase">
                        NCR VOUCHER №: {ncr.ncrNumber || ncr.inspectionNo}
                      </span>
                      <ApprovalStatusBadge
                        entityType="QualityInspection"
                        entityId={ncr.id}
                        entityTitle={`NCR ${ncr.ncrNumber || ncr.inspectionNo}`}
                        currentStatus={isResolved ? "APPROVED" : "PENDING"}
                        size="xs"
                      />
                    </div>
                    <div className="text-right text-[11px] font-mono">
                      <div>Date: {formattedDate} {ncr.dateEth ? `(${ncr.dateEth})` : ""}</div>
                      <div className="text-slate-600 text-[10px]">RFI Ref: {ncr.rfiNumber || "Direct Quality Finding"}</div>
                    </div>
                  </div>

                  {/* Identification Grid: 2-Columns */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    {/* Left: Project & Location */}
                    <div className="border border-black p-3 bg-slate-50/50">
                      <div className="font-bold text-[10px] text-slate-600 uppercase border-b border-black/30 pb-1 mb-2">
                        የፕሮጀክት እና የቦታ መረጃ / PROJECT &amp; LOCATION AUDIT
                      </div>
                      <div className="space-y-1">
                        <div>
                          <span className="font-semibold text-slate-600">Project: </span>
                          <span className="font-bold text-black">{ncr.project.name}</span>
                          <span className="font-mono text-slate-500 ml-1">({ncr.project.code})</span>
                        </div>
                        <div>
                          <span className="font-semibold text-slate-600">Site Location: </span>
                          <span className="text-black">{ncr.project.location || "Addis Ababa / Regional Project"}</span>
                        </div>
                        <div>
                          <span className="font-semibold text-slate-600">Chainage / Station: </span>
                          <span className="font-mono font-bold text-blue-900">{ncr.chainageLocation || "-"}</span>
                        </div>
                        <div>
                          <span className="font-semibold text-slate-600">Structural Element: </span>
                          <span className="font-bold text-black">{ncr.structureElement || "Structural Civil Works"}</span>
                        </div>
                      </div>
                    </div>

                    {/* Right: Technical Specification & Variance */}
                    <div className="border border-black p-3 bg-red-50/30">
                      <div className="font-bold text-[10px] text-red-900 uppercase border-b border-black/30 pb-1 mb-2 flex items-center justify-between">
                        <span>የቴክኒክ መመዘኛ እና የላብራቶሪ ውጤት / SPECIFICATION &amp; VARIANCE</span>
                        <span className="px-1.5 py-0.2 rounded font-mono font-bold text-[9px] bg-red-100 text-red-900 border border-red-300">
                          SEVERITY: {ncr.result === "FAIL" ? "CRITICAL" : "MAJOR"}
                        </span>
                      </div>
                      <div className="space-y-1">
                        <div>
                          <span className="font-semibold text-slate-600">Inspection Type: </span>
                          <span className="font-bold text-black">{ncr.inspectionType.replace(/_/g, " ")}</span>
                        </div>
                        <div>
                          <span className="font-semibold text-slate-600">Specified Target: </span>
                          <span className="font-mono font-bold text-black">{ncr.targetSpecification || "Standard Specification"}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-600">Measured Outcome: </span>
                          <span className="font-mono font-black text-red-700 text-sm">
                            {ncr.measuredValue ?? "Deficient"}
                            {ncr.inspectionType === "CONCRETE_CUBE" ? " MPa" : ncr.inspectionType === "COMPACTION_TEST" ? "% MDD" : ""}
                          </span>
                          {ncr.slumpMm && (
                            <span className="text-[11px] text-slate-600">
                              (Slump: <strong className="text-red-900">{ncr.slumpMm} mm</strong>)
                            </span>
                          )}
                        </div>
                        <div>
                          <span className="font-semibold text-slate-600">Supervising Consultant: </span>
                          <span className="text-black font-medium">{ncr.supervisingConsultant || "Joint Consultant Representative"}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Section 1: Non-Conformance Description */}
                  <div className="border border-black p-3 bg-white">
                    <span className="text-[10px] font-bold text-red-900 block uppercase tracking-wider mb-1">
                      1. የጥራት ጉድለቱ ዝርዝር መግለጫ / NON-CONFORMANCE DESCRIPTION &amp; DEFICIENCY LOG:
                    </span>
                    <p className="text-xs text-black font-medium leading-relaxed">
                      {ncr.remarks || "Workmanship or material batch failed mandatory technical parameters and design tolerances."}
                    </p>
                  </div>

                  {/* Section 2: Root Cause Analysis */}
                  <div className="border border-black p-3 bg-slate-50">
                    <span className="text-[10px] font-bold text-slate-800 block uppercase tracking-wider mb-1">
                      2. የስህተቱ መነሻ ምክንያት ትንተና / ROOT CAUSE ANALYSIS (5-WHY / ISHIKAWA):
                    </span>
                    <p className="text-xs text-slate-700 leading-relaxed italic">
                      {ncr.inspectionType === "CONCRETE_CUBE"
                        ? "Unauthorized additional site water added to transit mixer to increase workability on site, causing w/c ratio to exceed 0.45 threshold. High ambient temperature without adequate curing."
                        : ncr.inspectionType === "COMPACTION_TEST"
                        ? "Subbase moisture content was 3.5% below Optimum Moisture Content (OMC). Insufficient pneumatic-tire roller passes on roadbed edge."
                        : "Spacing blocks displaced during heavy concrete vibration, reducing concrete cover to 18mm against 50mm nominal requirement."}
                    </p>
                  </div>

                  {/* Section 3 & 4: Corrective Action (CAPA) and Resolution */}
                  <div className="border-2 border-black p-3 bg-white space-y-2">
                    <div className="flex items-center justify-between border-b border-black/30 pb-1">
                      <span className="text-[10px] font-bold text-black uppercase tracking-wider">
                        3. የማስተካከያ እና የመከላከያ እርምጃ እቅድ / CORRECTIVE &amp; PREVENTIVE ACTION PLAN (CAPA):
                      </span>
                      {!isResolved && (
                        <button
                          type="button"
                          onClick={() => handleOpenResolveModal(ncr)}
                          className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded text-[11px] font-bold shadow-xs cursor-pointer print:hidden"
                        >
                          Resolve &amp; Close NCR
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-1">
                      <div>
                        <span className="text-[10px] font-bold text-slate-600 uppercase block">
                          Immediate Remedial Action (መፍትሔ እርምጃ):
                        </span>
                        <p className="text-xs font-semibold text-black mt-0.5">
                          {ncr.ncrResolution || "Pending submission of approved remedial method statement by Contractor."}
                        </p>
                      </div>

                      <div>
                        <span className="text-[10px] font-bold text-slate-600 uppercase block">
                          Consultant Verification Disposition (የአማካሪ ማረጋገጫ):
                        </span>
                        <p className="text-xs text-slate-800 mt-0.5">
                          {isResolved ? (
                            <span className="text-emerald-700 font-bold flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Rectified &amp; Approved by {ncr.consultantEngineerName || "Supervising RE"}
                            </span>
                          ) : (
                            <span className="text-red-700 font-bold flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" />
                              Awaiting core re-testing and formal consultant sign-off.
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Section 5: Official 4-Level Tripartite Sign-Off Grid */}
                  <div className="grid grid-cols-2 md:grid-cols-4 border-2 border-black divide-x-2 divide-black text-[10px] mt-2 bg-slate-50/60">
                    {/* Level 1: Issued By (QA/QC Engineer) */}
                    <div className="p-2.5 flex flex-col justify-between h-24">
                      <span className="font-bold uppercase text-[9px] text-slate-600">
                        1. ያዘጋጀው / ISSUED BY (QA/QC)
                      </span>
                      <div className="font-bold text-black border-b border-dotted border-black pb-0.5">
                        {ncr.inspector || "Site QA/QC Engineer"}
                      </div>
                      <div className="flex justify-between text-[8px] text-slate-600">
                        <span>Sign: _______</span>
                        <span>Date: _______</span>
                      </div>
                    </div>

                    {/* Level 2: Acknowledged By (Contractor PM) */}
                    <div className="p-2.5 flex flex-col justify-between h-24">
                      <span className="font-bold uppercase text-[9px] text-slate-600">
                        2. የተቀበለው / ACKNOWLEDGED (PM)
                      </span>
                      <div className="font-bold text-black border-b border-dotted border-black pb-0.5">
                        {ncr.siteEngineer || "Contractor Project Manager"}
                      </div>
                      <div className="flex justify-between text-[8px] text-slate-600">
                        <span>Sign: _______</span>
                        <span>Date: _______</span>
                      </div>
                    </div>

                    {/* Level 3: CAPA Proposed (Lead Structural/Highway Engineer) */}
                    <div className="p-2.5 flex flex-col justify-between h-24">
                      <span className="font-bold uppercase text-[9px] text-slate-600">
                        3. ያረጋገጠው / CAPA PROPOSED
                      </span>
                      <div className="font-bold text-black border-b border-dotted border-black pb-0.5">
                        {ncr.qaQcManager || "Chief QA/QC Directorate"}
                      </div>
                      <div className="flex justify-between text-[8px] text-slate-600">
                        <span>Sign: _______</span>
                        <span>Date: _______</span>
                      </div>
                    </div>

                    {/* Level 4: Approved & Closed By (Supervising Consultant) */}
                    <div className="p-2.5 flex flex-col justify-between h-24 bg-emerald-50/40">
                      <span className="font-bold uppercase text-[9px] text-emerald-900">
                        4. ያፀደቀው / APPROVED &amp; CLOSED
                      </span>
                      <div className="font-bold text-emerald-950 border-b border-dotted border-black pb-0.5">
                        {ncr.consultantEngineerName || "Resident Engineer (RE)"}
                      </div>
                      <div className="flex justify-between text-[8px] text-slate-600">
                        <span>Sign: _______</span>
                        <span>Date: _______</span>
                      </div>
                    </div>
                  </div>

                </div>
              );
            })}
          </div>
        )}

        {/* Footer Audit Notice */}
        <div className="border-t border-black/40 pt-3 flex flex-col sm:flex-row justify-between items-center text-[10px] text-slate-600">
          <div className="flex items-center gap-2">
            <CompanyLogo size={16} className="rounded-full shadow-xs" />
            <span>Powered by AGA ERP • Specialized Construction &amp; Civil Engineering Suite</span>
          </div>
          <div>Form Ref: OF/AGA/QAD/014 • Issue № 1 • Technical Audit &amp; Non-Conformance Report</div>
        </div>

      </div>

      {/* Modal: Resolve / Rectify NCR */}
      {activeNcrForResolution && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-amber-600" />
                <h3 className="font-bold text-base text-slate-900 dark:text-white">
                  Resolve Non-Conformance (OF-014)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveNcrForResolution(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg text-xs space-y-1">
              <div>
                <strong>NCR Ref:</strong> {activeNcrForResolution.ncrNumber || activeNcrForResolution.inspectionNo}
              </div>
              <div>
                <strong>Project:</strong> {activeNcrForResolution.project.name}
              </div>
              <div>
                <strong>Structure:</strong> {activeNcrForResolution.structureElement} ({activeNcrForResolution.chainageLocation})
              </div>
            </div>

            {actionError && (
              <div className="p-3 bg-red-50 dark:bg-red-950/60 border border-red-300 dark:border-red-800 rounded-lg text-xs text-red-800 dark:text-red-200">
                {actionError}
              </div>
            )}

            <form onSubmit={handleSubmitResolution} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Corrective &amp; Remedial Action Statement (CAPA) *
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Detail the remedial action taken (e.g., core extraction results, structural encasement, re-rolling, or concession agreement)..."
                  value={resolutionText}
                  onChange={(e) => setResolutionText(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Supervising Consultant Engineer Approver *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Eng. Petros Hailu (Resident Materials Engineer)"
                  value={consultantName}
                  onChange={(e) => setConsultantName(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Re-inspection Outcome Status *
                </label>
                <select
                  value={retestOutcome}
                  onChange={(e) => setRetestOutcome(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                  <option value="PASS">PASS (Defect 100% Rectified to Specification)</option>
                  <option value="CONDITIONAL_PASS">CONDITIONAL PASS (Cleared with Structural Collar / Concession)</option>
                  <option value="REWORK_REQUIRED">REWORK REQUIRED (Subsequent Test Required)</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setActiveNcrForResolution(null)}
                  className="px-4 py-2 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {isPending ? "Submitting..." : "Approve & Close NCR"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

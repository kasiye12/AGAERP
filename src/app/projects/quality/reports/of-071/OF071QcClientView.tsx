"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  ClipboardCheck,
  CheckCircle2,
  AlertTriangle,
  FileSpreadsheet,
  ArrowLeft,
  Search,
  Filter,
  Check,
  X,
  Layers,
  Building2,
  Calendar,
  Clock,
  Printer,
  Sparkles,
  Info,
  Scale,
  Award,
  TrendingUp,
  ShieldCheck,
  ShieldAlert,
  Flame,
  Activity,
  MapPin,
  Eye,
  FileText,
  ChevronRight,
  AlertOctagon,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  buildOF071QcExcelXml,
  downloadStyledExcelFile,
  OF071QcItem,
} from "@/lib/styledExcelExport";

export interface SerializedQualityInspection {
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
  securityHash: string | null;
  projectId: string;
  projectName: string;
  projectCode: string;
  projectLocation: string | null;
}

export function OF071QcClientView({
  inspections,
  projects,
}: {
  inspections: SerializedQualityInspection[];
  projects: Array<{ id: string; name: string; code: string }>;
}) {
  const settings = useCompanySettings();
  const [activeTab, setActiveTab] = useState<"master" | "concrete" | "compaction" | "asphalt" | "consultant">("master");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("ALL");
  const [selectedType, setSelectedType] = useState<string>("ALL");
  const [selectedResult, setSelectedResult] = useState<string>("ALL");
  const [selectedAge, setSelectedAge] = useState<string>("ALL");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [selectedCertificate, setSelectedCertificate] = useState<SerializedQualityInspection | null>(null);

  // Filtered Inspections
  const filteredInspections = useMemo(() => {
    return inspections.filter((i) => {
      const matchProject =
        selectedProjectId === "ALL" || i.projectId === selectedProjectId;
      const matchType =
        selectedType === "ALL" || i.inspectionType === selectedType;
      const matchResult =
        selectedResult === "ALL" || i.result === selectedResult;
      const matchAge =
        selectedAge === "ALL" ||
        (i.sampleAgeDays !== null && String(i.sampleAgeDays) === selectedAge);

      const s = searchTerm.toLowerCase();
      const matchSearch =
        !s ||
        (i.inspectionNo && i.inspectionNo.toLowerCase().includes(s)) ||
        (i.rfiNumber && i.rfiNumber.toLowerCase().includes(s)) ||
        (i.structureElement && i.structureElement.toLowerCase().includes(s)) ||
        (i.chainageLocation && i.chainageLocation.toLowerCase().includes(s)) ||
        (i.inspector && i.inspector.toLowerCase().includes(s)) ||
        (i.supervisingConsultant && i.supervisingConsultant.toLowerCase().includes(s)) ||
        (i.projectName && i.projectName.toLowerCase().includes(s));

      return matchProject && matchType && matchResult && matchAge && matchSearch;
    });
  }, [inspections, selectedProjectId, selectedType, selectedResult, selectedAge, searchTerm]);

  // Overall KPIs
  const totalTests = filteredInspections.length;

  const passedTests = useMemo(() => {
    return filteredInspections.filter((i) => i.result === "PASS").length;
  }, [filteredInspections]);

  const conditionalPassTests = useMemo(() => {
    return filteredInspections.filter(
      (i) => i.result === "CONDITIONAL_PASS" || i.result === "REWORK"
    ).length;
  }, [filteredInspections]);

  const failedTests = useMemo(() => {
    return filteredInspections.filter((i) => i.result === "FAIL" || i.ncrIssued).length;
  }, [filteredInspections]);

  const passRate = totalTests > 0 ? ((passedTests + conditionalPassTests * 0.5) / totalTests) * 100 : 0;

  // Concrete Cubes subset
  const concreteTests = useMemo(() => {
    return filteredInspections.filter((i) => i.inspectionType === "CONCRETE_CUBE");
  }, [filteredInspections]);

  // Compaction subset
  const compactionTests = useMemo(() => {
    return filteredInspections.filter((i) => i.inspectionType === "COMPACTION_TEST");
  }, [filteredInspections]);

  // Asphalt subset
  const asphaltTests = useMemo(() => {
    return filteredInspections.filter((i) => i.inspectionType === "ASPHALT_MARSHALL");
  }, [filteredInspections]);

  // Excel Exporter
  const handleExportExcel = () => {
    const items: OF071QcItem[] = filteredInspections.map((i) => ({
      inspectionNo: i.inspectionNo || "QC-TEST",
      rfiNumber: i.rfiNumber || "",
      inspectionType: i.inspectionType,
      date: i.date,
      dateEth: i.dateEth || "",
      projectName: i.projectName,
      chainageLocation: i.chainageLocation || "",
      structureElement: i.structureElement || "",
      targetSpecification: i.targetSpecification || "",
      measuredValue: i.measuredValue,
      slumpMm: i.slumpMm,
      sampleAgeDays: i.sampleAgeDays,
      inspector: i.inspector,
      supervisingConsultant: i.supervisingConsultant || "Resident Consultant",
      consultantEngineerName: i.consultantEngineerName || "Materials Eng.",
      result: i.result,
      ncrIssued: i.ncrIssued,
      ncrNumber: i.ncrNumber || "",
      remarks: i.remarks || "",
    }));

    const xml = buildOF071QcExcelXml(
      {
        generatedAt: new Date().toISOString(),
        generatedBy: "Quality Assurance & Material Lab Directorate",
        filterProject: selectedProjectId,
        filterType: selectedType,
        totalTests,
        passedTests,
        failedTests,
        conditionalPassTests,
        passRate,
        items,
      },
      {
        companyNameAm: settings.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ",
        companyNameEn: settings.companyNameEn || "TNT CONSTRUCTION & TRADING",
      }
    );

    const filename = `OF_071_Material_Lab_Tests_${new Date().toISOString().split("T")[0]}.xls`;
    downloadStyledExcelFile(xml, filename);
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case "CONCRETE_CUBE":
        return { label: "Concrete Cube (ASTM C39)", am: "የኮንክሪት ኩብ ስብራት", bg: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border-blue-200" };
      case "COMPACTION_TEST":
        return { label: "Compaction / FDT (AASHTO T-191)", am: "የአፈር ጥግግት ምርመራ", bg: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-200" };
      case "ASPHALT_MARSHALL":
        return { label: "Asphalt Marshall (ASTM D6927)", am: "የአስፋልት ማርሻል ምርመራ", bg: "bg-slate-800 text-slate-100 dark:bg-slate-700 dark:text-slate-200 border-slate-600" };
      case "PRE_CONCRETE":
        return { label: "Pre-Pour Reinforcement Inspection", am: "ቅድመ-ኮንክሪት ብረት ምርመራ", bg: "bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 border-purple-200" };
      case "MATERIAL_INSPECTION":
        return { label: "Raw Materials Inspection", am: "ጥሬ ዕቃዎች ምርመራ", bg: "bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300 border-teal-200" };
      default:
        return { label: type, am: type, bg: "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border-slate-200" };
    }
  };

  const getResultBadge = (result: string, ncrIssued: boolean) => {
    if (result === "FAIL" || ncrIssued) {
      return (
        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300 border border-red-300 flex items-center gap-1 justify-center">
          <X className="w-3 h-3" /> REJECTED / NCR
        </span>
      );
    }
    if (result === "CONDITIONAL_PASS" || result === "REWORK") {
      return (
        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300 flex items-center gap-1 justify-center">
          <AlertTriangle className="w-3 h-3" /> CONDITIONAL
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 flex items-center gap-1 justify-center">
        <Check className="w-3 h-3" /> ACCEPTED / PASS
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* 1. Header with Breadcrumbs & Action Buttons */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
            <Link
              href="/projects/quality"
              className="hover:text-sky-600 transition-colors flex items-center gap-1 font-medium"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Quality Engine
            </Link>
            <span>/</span>
            <span className="text-slate-900 dark:text-white font-medium">
              Form OF/AGA/QC/071
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 rounded-xl">
              <ClipboardCheck className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  Material Lab Test Certificate &amp; QA/QC Inspection Dossier
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300 border border-sky-300 dark:border-sky-800 font-mono">
                  MODEL QC-01
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-serif mt-0.5">
                የጥራት ማረጋገጫ እና የማቴሪያል ላቦራቶሪ ምርመራ የምስክር ወረቀት ሰነድ • ASTM C39 • ASTM D1556 • ASTM D6927 • ERA Standard Specs
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/audit/ncr/reports/of-014"
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900/50 hover:bg-red-100 transition shadow-xs"
          >
            <ShieldAlert className="w-4 h-4 text-red-600" />
            <span>Open OF-014 NCRs</span>
          </Link>
          <PrintButton />
          <button
            onClick={handleExportExcel}
            className="flex items-center gap-1.5 px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold transition-all shadow-md hover:scale-[1.02]"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Export Official Excel (OF-071)</span>
          </button>
        </div>
      </div>

      {/* 2. Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1 */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Tests Performed
            </span>
            <div className="p-2 bg-sky-50 dark:bg-sky-950/60 rounded-xl text-sky-600">
              <ClipboardCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-black text-slate-900 dark:text-white font-mono">
              {totalTests}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Across concrete, soil compaction &amp; asphalt mix
            </p>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Quality Acceptance Rate
            </span>
            <div className="p-2 bg-emerald-50 dark:bg-emerald-950/60 rounded-xl text-emerald-600">
              <Award className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
              {passRate.toFixed(1)}%
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {passedTests} fully accepted &bull; {conditionalPassTests} conditional
            </p>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Defects &amp; Rejections
            </span>
            <div className="p-2 bg-red-50 dark:bg-red-950/60 rounded-xl text-red-600">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-black text-red-600 dark:text-red-400 font-mono">
              {failedTests}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Formal Non-Conformance Reports (NCR-01) logged
            </p>
          </div>
        </div>

        {/* KPI 4 */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Concrete Cube Tests
            </span>
            <div className="p-2 bg-purple-50 dark:bg-purple-950/60 rounded-xl text-purple-600">
              <Activity className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-black text-slate-900 dark:text-white font-mono">
              {concreteTests.length}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              7d early release &amp; 28d compliance crushing batches
            </p>
          </div>
        </div>
      </div>

      {/* 3. Filter Toolbar & Tabs */}
      <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row gap-3">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by test №, RFI number, chainage, structure element, inspector..."
              className="w-full pl-9 pr-4 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-sky-500"
            />
          </div>

          {/* Project */}
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-sky-500"
          >
            <option value="ALL">All Active Projects ({projects.length})</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} - {p.name}
              </option>
            ))}
          </select>

          {/* Type */}
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-sky-500"
          >
            <option value="ALL">All Laboratory Tests</option>
            <option value="CONCRETE_CUBE">Concrete Cube Crushing (ASTM C39)</option>
            <option value="COMPACTION_TEST">Soil Compaction / FDT (ASTM D1556)</option>
            <option value="ASPHALT_MARSHALL">Asphalt Marshall (ASTM D6927)</option>
            <option value="PRE_CONCRETE">Pre-Pour Rebar Inspection</option>
            <option value="MATERIAL_INSPECTION">Raw Material Inspection</option>
          </select>

          {/* Result */}
          <select
            value={selectedResult}
            onChange={(e) => setSelectedResult(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-sky-500"
          >
            <option value="ALL">All Evaluation Results</option>
            <option value="PASS">Accepted / Pass</option>
            <option value="CONDITIONAL_PASS">Conditional Pass / Review</option>
            <option value="FAIL">Rejected / Fail (NCR)</option>
            <option value="REWORK">Rework Required</option>
          </select>

          {/* Sample Age */}
          <select
            value={selectedAge}
            onChange={(e) => setSelectedAge(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-sky-500"
          >
            <option value="ALL">All Specimen Ages</option>
            <option value="7">7 Days (Early Strength)</option>
            <option value="14">14 Days (Intermediate)</option>
            <option value="28">28 Days (Design Compliance)</option>
          </select>
        </div>

        {/* Tab Selection */}
        <div className="flex border-b border-slate-200 dark:border-slate-800 pt-2 gap-2">
          <button
            onClick={() => setActiveTab("master")}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === "master"
                ? "border-sky-600 text-sky-600 dark:text-sky-400"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            Master Laboratory Register ({filteredInspections.length})
          </button>
          <button
            onClick={() => setActiveTab("concrete")}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === "concrete"
                ? "border-sky-600 text-sky-600 dark:text-sky-400"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            Concrete Cube Crushing ({concreteTests.length})
          </button>
          <button
            onClick={() => setActiveTab("compaction")}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === "compaction"
                ? "border-sky-600 text-sky-600 dark:text-sky-400"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Soil Compaction / FDT ({compactionTests.length})
          </button>
          <button
            onClick={() => setActiveTab("asphalt")}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === "asphalt"
                ? "border-sky-600 text-sky-600 dark:text-sky-400"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            Asphalt Marshall ({asphaltTests.length})
          </button>
          <button
            onClick={() => setActiveTab("consultant")}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === "consultant"
                ? "border-sky-600 text-sky-600 dark:text-sky-400"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Consultant Endorsement Radar
          </button>
        </div>
      </div>

      {/* 4. Tab 1: Master Laboratory Register */}
      {activeTab === "master" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850/50 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-sky-600" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Quality Assurance &amp; Material Laboratory Master Log &bull; Form OF/AGA/QC/071
              </h2>
            </div>
            <span className="text-xs text-slate-500 font-mono">
              {filteredInspections.length} records matching filters
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                  <th className="p-3 font-semibold text-center w-10">№</th>
                  <th className="p-3 font-semibold">Test № &amp; RFI Ref</th>
                  <th className="p-3 font-semibold">Category</th>
                  <th className="p-3 font-semibold">Project &amp; Location</th>
                  <th className="p-3 font-semibold">Structure Element</th>
                  <th className="p-3 font-semibold">Specification</th>
                  <th className="p-3 font-semibold text-right">Measured</th>
                  <th className="p-3 font-semibold text-center">Age / Slump</th>
                  <th className="p-3 font-semibold text-center">Evaluation</th>
                  <th className="p-3 font-semibold">Consultant Sign-off</th>
                  <th className="p-3 font-semibold text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredInspections.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="p-8 text-center text-slate-500">
                      No quality inspection records match the selected filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredInspections.map((item, index) => {
                    const typeInfo = getTypeLabel(item.inspectionType);
                    return (
                      <tr
                        key={item.id}
                        className="hover:bg-sky-50/30 dark:hover:bg-sky-950/20 transition-colors"
                      >
                        <td className="p-3 text-center font-bold text-slate-400">
                          {index + 1}
                        </td>
                        <td className="p-3">
                          <div className="font-mono font-bold text-sky-700 dark:text-sky-300">
                            {item.inspectionNo || "QC-TEST"}
                          </div>
                          <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                            RFI: {item.rfiNumber || "Direct Pour"}
                          </div>
                        </td>
                        <td className="p-3">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${typeInfo.bg}`}
                          >
                            {typeInfo.label}
                          </span>
                        </td>
                        <td className="p-3">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {item.projectName}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono mt-0.5 flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-slate-400" />
                            {item.chainageLocation || "Site Yard"}
                          </div>
                        </td>
                        <td className="p-3 font-bold text-slate-800 dark:text-slate-200">
                          {item.structureElement || "Structural Foundation"}
                        </td>
                        <td className="p-3 text-[11px] text-slate-600 dark:text-slate-400 max-w-[180px] truncate" title={item.targetSpecification || ""}>
                          {item.targetSpecification || "Standard Project Specifications"}
                        </td>
                        <td className="p-3 text-right font-mono font-bold text-sm">
                          {item.measuredValue !== null ? (
                            <span
                              className={
                                item.result === "FAIL"
                                  ? "text-red-600 dark:text-red-400"
                                  : "text-emerald-600 dark:text-emerald-400"
                              }
                            >
                              {Number(item.measuredValue).toFixed(2)}
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="p-3 text-center font-mono text-[11px]">
                          {item.sampleAgeDays !== null ? (
                            <span className="font-bold text-slate-700 dark:text-slate-300">
                              {item.sampleAgeDays}d
                            </span>
                          ) : null}
                          {item.slumpMm !== null ? (
                            <div className="text-[10px] text-slate-400">
                              Slump: {Number(item.slumpMm).toFixed(0)}mm
                            </div>
                          ) : null}
                          {item.sampleAgeDays === null && item.slumpMm === null && (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="p-3 text-center">
                          {getResultBadge(item.result, item.ncrIssued)}
                        </td>
                        <td className="p-3">
                          <div className="font-bold text-slate-800 dark:text-slate-200">
                            {item.supervisingConsultant || "Consultant"}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            {item.consultantEngineerName || "Resident Engineer"}
                          </div>
                        </td>
                        <td className="p-3 text-center">
                          <button
                            onClick={() => setSelectedCertificate(item)}
                            className="p-1.5 rounded-lg border border-sky-200 dark:border-sky-800 hover:bg-sky-50 dark:hover:bg-sky-950/40 text-sky-600 dark:text-sky-400 transition"
                            title="Inspect Test Certificate"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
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

      {/* 5. Tab 2: Concrete Cube Crushing Analysis */}
      {activeTab === "concrete" && (
        <div className="space-y-4">
          <div className="p-4 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/60 rounded-2xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-blue-600 text-white rounded-xl">
                <Activity className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-blue-950 dark:text-blue-100">
                  ASTM C39 / ES ISO 1920: Compressive Strength of Concrete Cube Specimens
                </h3>
                <p className="text-xs text-blue-700 dark:text-blue-300 mt-0.5">
                  7-Day early striking assessment &bull; 28-Day characteristic cube crushing compliance (fck in MPa).
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {concreteTests.map((item) => {
              const measured = item.measuredValue ? Number(item.measuredValue) : 0;
              const is28d = item.sampleAgeDays === 28;
              const is7d = item.sampleAgeDays === 7;

              return (
                <div
                  key={item.id}
                  className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-xs text-sky-700 dark:text-sky-300">
                          {item.inspectionNo}
                        </span>
                        {getResultBadge(item.result, item.ncrIssued)}
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                        {item.structureElement || "Cast In-Situ Concrete"}
                      </h4>
                      <p className="text-xs text-slate-500 font-mono mt-0.5">
                        {item.chainageLocation || "Site Sector"} &bull; {item.projectName}
                      </p>
                    </div>
                    <button
                      onClick={() => setSelectedCertificate(item)}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-sky-600 transition"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Design Specification:</span>
                      <span className="font-bold text-slate-900 dark:text-white truncate max-w-[180px]">
                        {item.targetSpecification || "C-25 / C-30"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Specimen Age:</span>
                      <span className="font-mono font-bold text-slate-900 dark:text-white">
                        {item.sampleAgeDays ? `${item.sampleAgeDays} Days` : "Not specified"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Slump Measurement:</span>
                      <span className="font-mono text-slate-900 dark:text-white">
                        {item.slumpMm ? `${Number(item.slumpMm).toFixed(0)} mm` : "N/A"}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-baseline justify-between">
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-semibold">Crushing Strength</span>
                      <div className="text-xl font-black font-mono text-sky-600 dark:text-sky-400">
                        {measured.toFixed(1)} <span className="text-xs font-normal text-slate-500">MPa</span>
                      </div>
                    </div>
                    <div className="text-right text-[11px] text-slate-500 font-mono">
                      Date: {item.date.slice(0, 10)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 6. Tab 3: Soil & Compaction Analysis */}
      {activeTab === "compaction" && (
        <div className="space-y-4">
          <div className="p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 rounded-2xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-amber-600 text-white rounded-xl">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-amber-950 dark:text-amber-100">
                  AASHTO T-191 / ASTM D1556: Field Density Test (FDT) &amp; Compaction
                </h3>
                <p className="text-xs text-amber-700 dark:text-amber-300 mt-0.5">
                  Sand cone method, in-situ dry density vs. Maximum Dry Density (MDD), subgrade/subbase compaction acceptance.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {compactionTests.map((item) => {
              const measured = item.measuredValue ? Number(item.measuredValue) : 0;
              const isPass = measured >= 95;

              return (
                <div
                  key={item.id}
                  className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-xs text-amber-700 dark:text-amber-300">
                          {item.inspectionNo}
                        </span>
                        {getResultBadge(item.result, item.ncrIssued)}
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                        {item.structureElement || "Subgrade / Sub-base Layer"}
                      </h4>
                      <p className="text-xs text-slate-500 font-mono mt-0.5">
                        Chainage: {item.chainageLocation || "Main Roadway Corridor"}
                      </p>
                    </div>
                    <button
                      onClick={() => setSelectedCertificate(item)}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-amber-600 transition"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-500">Degree of Compaction</span>
                      <span className="font-bold text-slate-900 dark:text-white font-mono">
                        {measured.toFixed(1)}% MDD
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2.5 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          measured >= 98
                            ? "bg-emerald-500"
                            : measured >= 95
                            ? "bg-blue-600"
                            : "bg-red-600"
                        }`}
                        style={{ width: `${Math.min(100, (measured / 105) * 100)}%` }}
                      />
                    </div>
                  </div>

                  <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Required Specification:</span>
                      <span className="font-bold text-slate-900 dark:text-white">
                        {item.targetSpecification || ">= 95% / 98% MDD"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">RFI Endorsement:</span>
                      <span className="font-mono text-slate-900 dark:text-white">
                        {item.rfiNumber || "Direct Layer Pour"}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 7. Tab 4: Asphalt Marshall Analysis */}
      {activeTab === "asphalt" && (
        <div className="space-y-4">
          <div className="p-4 bg-slate-850 text-white border border-slate-700 rounded-2xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-slate-700 rounded-xl text-amber-400">
                <Flame className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold">
                  ASTM D6927 / AASHTO T-245: Asphalt Concrete Marshall Stability &amp; Flow
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  Hot Mix Asphalt (HMA), Binder Course (AC 19/25), Wearing Course, Marshall Stability (kN) and Flow (mm).
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {asphaltTests.map((item) => (
              <div
                key={item.id}
                className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-xs text-sky-700 dark:text-sky-300">
                        {item.inspectionNo}
                      </span>
                      {getResultBadge(item.result, item.ncrIssued)}
                    </div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                      {item.structureElement || "Asphalt Concrete Wearing Course"}
                    </h4>
                    <p className="text-xs text-slate-500 font-mono mt-0.5">
                      {item.chainageLocation || "Highway Surface Section"}
                    </p>
                  </div>
                  <button
                    onClick={() => setSelectedCertificate(item)}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-sky-600 transition"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl text-center">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-semibold">Marshall Stability</span>
                    <div className="text-lg font-black font-mono text-slate-900 dark:text-white mt-1">
                      {item.measuredValue ? Number(item.measuredValue).toFixed(1) : "—"} <span className="text-xs font-normal">kN</span>
                    </div>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-semibold">Target Criteria</span>
                    <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                      {item.targetSpecification || ">= 9.0 kN"}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 8. Tab 5: Consultant Endorsement Radar */}
      {activeTab === "consultant" && (
        <div className="space-y-4">
          <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 rounded-2xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-600 text-white rounded-xl">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-emerald-950 dark:text-emerald-100">
                  Supervising Consultant Engineer Laboratory Endorsements &amp; RFI Status
                </h3>
                <p className="text-xs text-emerald-700 dark:text-emerald-300 mt-0.5">
                  Joint inspection sign-offs, materials approvals, and verification against contract technical specifications.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {filteredInspections.map((item) => (
              <div
                key={item.id}
                className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    <ClipboardCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-sm text-slate-900 dark:text-white">
                        {item.inspectionNo}
                      </span>
                      <span className="text-xs font-mono text-slate-500">
                        (RFI: {item.rfiNumber || "Direct Inspection"})
                      </span>
                      {getResultBadge(item.result, item.ncrIssued)}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {item.projectName} &bull; {item.structureElement} &bull; Spec: {item.targetSpecification}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-6">
                  <div className="text-right">
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      {item.supervisingConsultant || "Supervising Consultant"}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {item.consultantEngineerName || "Resident Materials Eng."}
                    </div>
                  </div>

                  <button
                    onClick={() => setSelectedCertificate(item)}
                    className="px-3 py-1.5 text-xs font-bold rounded-xl border border-sky-200 dark:border-sky-800 text-sky-600 dark:text-sky-400 hover:bg-sky-50 transition"
                  >
                    View Certificate
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 9. Single Certificate Detailed Inspection Modal */}
      {selectedCertificate && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 rounded-2xl">
                  <ClipboardCheck className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-black text-slate-900 dark:text-white">
                      Official Material Laboratory Test Certificate
                    </h3>
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300">
                      MODEL QC-01
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 font-mono mt-0.5">
                    {selectedCertificate.inspectionNo} &bull; Form Ref: OF/AGA/QC/071
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedCertificate(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Certificate Details */}
            <div className="space-y-4 text-xs">
              <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Test Category:</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {selectedCertificate.inspectionType.replace(/_/g, " ")}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Project / Site:</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {selectedCertificate.projectName} ({selectedCertificate.projectCode})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">RFI Endorsement Number:</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {selectedCertificate.rfiNumber || "Direct Quality Pour"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Chainage / Station:</span>
                  <span className="font-mono text-slate-900 dark:text-white">
                    {selectedCertificate.chainageLocation || "Not specified"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Structural Element:</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {selectedCertificate.structureElement || "Cast In-Situ Element"}
                  </span>
                </div>
              </div>

              {/* Measured vs Target Spec */}
              <div className="grid grid-cols-2 gap-3 p-4 bg-sky-50 dark:bg-sky-950/30 rounded-xl text-center">
                <div>
                  <div className="text-[10px] text-slate-500 uppercase font-semibold">
                    Target Specification
                  </div>
                  <div className="text-xs font-black text-slate-800 dark:text-slate-200 mt-1">
                    {selectedCertificate.targetSpecification || "Standard Specifications"}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-sky-700 dark:text-sky-300 uppercase font-semibold">
                    Measured Outcome
                  </div>
                  <div className="text-xl font-black font-mono text-sky-900 dark:text-sky-100 mt-1">
                    {selectedCertificate.measuredValue !== null ? Number(selectedCertificate.measuredValue).toFixed(2) : "—"}
                  </div>
                </div>
              </div>

              {/* Physical Parameters */}
              <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Sample Age:</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {selectedCertificate.sampleAgeDays ? `${selectedCertificate.sampleAgeDays} Days` : "N/A"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Slump (ASTM C143):</span>
                  <span className="font-mono text-slate-900 dark:text-white">
                    {selectedCertificate.slumpMm ? `${Number(selectedCertificate.slumpMm).toFixed(0)} mm` : "N/A"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Testing Date:</span>
                  <span className="font-mono text-slate-900 dark:text-white">
                    {selectedCertificate.date.slice(0, 10)} {selectedCertificate.dateEth ? `(${selectedCertificate.dateEth})` : ""}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Testing Technician / Inspector:</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {selectedCertificate.inspector}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Supervising Consultant:</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {selectedCertificate.supervisingConsultant || "Consultant"} ({selectedCertificate.consultantEngineerName || "Materials Eng."})
                  </span>
                </div>
                {selectedCertificate.securityHash && (
                  <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-slate-700">
                    <span className="text-slate-500">Digital Validation Checksum:</span>
                    <span className="font-mono text-[10px] text-slate-400 truncate max-w-[200px]">
                      {selectedCertificate.securityHash}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-200 dark:border-slate-800">
              <button
                onClick={() => setSelectedCertificate(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 10. 4-Tier Quality Governance Matrix */}
      <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="border-b border-slate-200 dark:border-slate-800 pb-3 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              4-Tier Statutory Quality Governance &amp; Laboratory Sign-off Matrix
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              የጥራት ቁጥጥርና የላቦራቶሪ ምርመራ ማረጋገጫ • Required for ASTM, ERA &amp; FIDIC Cl. 7 Joint Quality Endorsements
            </p>
          </div>
          <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300">
            Form OF/AGA/QC/071
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Sign 1 */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60">
            <span className="text-[10px] font-bold text-sky-600 dark:text-sky-400 uppercase tracking-wider">
              1. Materials Lab Technician
            </span>
            <div className="mt-2 space-y-1">
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                Yohannes Tefera
              </div>
              <div className="text-[11px] text-slate-500">
                Chief Materials Laboratory Tester
              </div>
              <div className="pt-3 border-t border-slate-200 dark:border-slate-700 mt-2 text-[10px] text-slate-400">
                Sign: ____________________
              </div>
            </div>
          </div>

          {/* Sign 2 */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60">
            <span className="text-[10px] font-bold text-sky-600 dark:text-sky-400 uppercase tracking-wider">
              2. Contractor QA/QC Manager
            </span>
            <div className="mt-2 space-y-1">
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                Eng. Binyam Hailu
              </div>
              <div className="text-[11px] text-slate-500">
                Quality Assurance &amp; QC Directorate
              </div>
              <div className="pt-3 border-t border-slate-200 dark:border-slate-700 mt-2 text-[10px] text-slate-400">
                Sign: ____________________
              </div>
            </div>
          </div>

          {/* Sign 3 */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60">
            <span className="text-[10px] font-bold text-sky-600 dark:text-sky-400 uppercase tracking-wider">
              3. Resident Materials Engineer
            </span>
            <div className="mt-2 space-y-1">
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                Eng. Kassa Mengistu
              </div>
              <div className="text-[11px] text-slate-500">
                Supervising Consultant Materials Eng.
              </div>
              <div className="pt-3 border-t border-slate-200 dark:border-slate-700 mt-2 text-[10px] text-slate-400">
                Sign: ____________________
              </div>
            </div>
          </div>

          {/* Sign 4 */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60">
            <span className="text-[10px] font-bold text-sky-600 dark:text-sky-400 uppercase tracking-wider">
              4. Project Manager / Resident Eng.
            </span>
            <div className="mt-2 space-y-1">
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                Eng. Samuel Girma
              </div>
              <div className="text-[11px] text-slate-500">
                Resident Project Manager
              </div>
              <div className="pt-3 border-t border-slate-200 dark:border-slate-700 mt-2 text-[10px] text-slate-400">
                Sign: ____________________
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

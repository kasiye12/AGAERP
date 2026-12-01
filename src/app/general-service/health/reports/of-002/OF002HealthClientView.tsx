"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  HeartPulse,
  Stethoscope,
  ShieldAlert,
  ShieldCheck,
  Building2,
  DollarSign,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  FileText,
  FileSpreadsheet,
  ArrowLeft,
  Eye,
  Printer,
  X,
  Scale,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  buildOF002HealthExcelXml,
  downloadStyledExcelFile,
  OF002HealthClaimItem,
} from "@/lib/styledExcelExport";

export interface SerializedMedicalClaimDossier {
  id: string;
  claimNumber: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  department: string;
  facilityId: string;
  facilityCode: string;
  facilityName: string;
  facilityType: string;
  claimType: string;
  description: string;
  amountClaimed: number;
  amountApproved: number;
  incidentDate: string;
  filingDate: string;
  status: string;
}

export interface SerializedHealthFacilityDossier {
  id: string;
  facilityCode: string;
  name: string;
  type: string;
  location: string;
  contactNumber: string;
  status: string;
  claimsCount: number;
}

interface OF002HealthClientViewProps {
  claims: SerializedMedicalClaimDossier[];
  facilities: SerializedHealthFacilityDossier[];
}

export function OF002HealthClientView({
  claims,
  facilities,
}: OF002HealthClientViewProps) {
  const settings = useCompanySettings();

  const [activeTab, setActiveTab] = useState<
    "claims" | "accidents" | "facilities" | "governance"
  >("claims");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [selectedFacility, setSelectedFacility] = useState<string>("ALL");

  const [inspectClaim, setInspectClaim] =
    useState<SerializedMedicalClaimDossier | null>(null);
  const [printClaim, setPrintClaim] =
    useState<SerializedMedicalClaimDossier | null>(null);

  const filteredClaims = useMemo(() => {
    return claims.filter((c) => {
      const matchType = selectedType === "ALL" || c.claimType === selectedType;
      const matchStat = selectedStatus === "ALL" || c.status === selectedStatus;
      const matchFac =
        selectedFacility === "ALL" || c.facilityId === selectedFacility;
      const q = searchTerm.trim().toLowerCase();
      const matchSearch =
        !q ||
        c.claimNumber.toLowerCase().includes(q) ||
        c.employeeName.toLowerCase().includes(q) ||
        c.employeeCode.toLowerCase().includes(q) ||
        c.facilityName.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q);
      return matchType && matchStat && matchFac && matchSearch;
    });
  }, [claims, selectedType, selectedStatus, selectedFacility, searchTerm]);

  const accidentClaims = useMemo(
    () => filteredClaims.filter((c) => c.claimType === "WORKPLACE_ACCIDENT"),
    [filteredClaims]
  );

  const kpis = useMemo(() => {
    const totalClaimed = filteredClaims.reduce(
      (sum, c) => sum + c.amountClaimed,
      0
    );
    const totalApproved = filteredClaims.reduce(
      (sum, c) => sum + c.amountApproved,
      0
    );
    const approvalRatio =
      totalClaimed > 0 ? (totalApproved / totalClaimed) * 100 : 100;

    return {
      totalClaims: filteredClaims.length,
      workplaceAccidents: accidentClaims.length,
      totalClaimed,
      totalApproved,
      approvalRatio,
      networkCount: facilities.length,
    };
  }, [filteredClaims, accidentClaims, facilities]);

  const handleExportExcel = () => {
    const items: OF002HealthClaimItem[] = filteredClaims.map((c) => ({
      claimNumber: c.claimNumber,
      employeeCode: c.employeeCode,
      employeeName: c.employeeName,
      department: c.department,
      facilityName: c.facilityName,
      facilityType: c.facilityType,
      claimType: c.claimType,
      description: c.description,
      incidentDate: formatDeterministicDate(c.incidentDate),
      filingDate: formatDeterministicDate(c.filingDate),
      amountClaimed: c.amountClaimed,
      amountApproved: c.amountApproved,
      status: c.status,
    }));

    const xml = buildOF002HealthExcelXml(
      {
        generatedAt: new Date().toISOString(),
        generatedBy: "General Services & Occupational Health Desk",
        totalClaims: kpis.totalClaims,
        workplaceAccidents: kpis.workplaceAccidents,
        totalClaimed: kpis.totalClaimed,
        totalApproved: kpis.totalApproved,
        networkCount: kpis.networkCount,
        items,
      },
      {
        companyNameAm: settings?.companyNameAm,
        companyNameEn: settings?.companyNameEn,
      }
    );

    downloadStyledExcelFile(
      xml,
      `OF-002_Occupational_Health_Claims_${new Date().toISOString().split("T")[0]}.xls`
    );
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "APPROVED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
            <CheckCircle2 className="w-3 h-3" /> Approved
          </span>
        );
      case "REJECTED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300">
            Rejected
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
            <Clock className="w-3 h-3" /> {status.replace(/_/g, " ")}
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-16">
      {/* Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-rose-950 to-slate-900 border-b border-rose-800/40 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-3">
                <Link
                  href="/general-service/health"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-300 hover:text-white bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Health &amp; Safety Hub
                </Link>
                <span className="px-2.5 py-1 rounded-md text-[11px] font-mono font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                  FORM OF/AGA/GS/002 &bull; MODEL OSH-01
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-3">
                <HeartPulse className="w-7 h-7 text-rose-400 shrink-0" />
                Occupational Health, Medical Claims &amp; Clinic Network Dossier
              </h1>
              <p className="text-xs sm:text-sm text-rose-200/90 font-medium">
                የሠራተኞች የሕክምና ወጪ፣ የሥራ ላይ አደጋ ማካካሻ እና የጤና ተቋማት መዝገብ &bull; Labour Proc. No. 1156/2019 Art. 92 &amp; 109
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                onClick={handleExportExcel}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-900/30 transition-all cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" />
                Export Excel (.xls)
              </button>
              <PrintButton />
            </div>
          </div>

          {/* 4 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-rose-300 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Medical Claims Filed
                </span>
                <FileText className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-white font-mono">
                {kpis.totalClaims}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                Registered Staff Health Claims
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-amber-300 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Workplace Injuries (OSHA)
                </span>
                <ShieldAlert className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-amber-400 font-mono">
                {kpis.workplaceAccidents}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                Art. 109 Mandatory Employer Coverage
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-emerald-300 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Approved Subsidies ({kpis.approvalRatio.toFixed(1)}%)
                </span>
                <DollarSign className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-emerald-400 font-mono">
                {kpis.totalApproved.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                })}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                ETB of {kpis.totalClaimed.toLocaleString()} Claimed
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-sky-300 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Accredited Clinics
                </span>
                <Stethoscope className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-white font-mono">
                {kpis.networkCount}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                Hospitals, Clinics &amp; Insurers
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 space-y-6 print:hidden">
        {/* Filter Bar */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search claim #, employee name/code, facility, or diagnosis..."
              className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400" />
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2"
              >
                <option value="ALL">All Claim Types</option>
                <option value="WORKPLACE_ACCIDENT">Workplace Accident</option>
                <option value="REIMBURSEMENT">Medical Reimbursement</option>
                <option value="REFERRAL">Hospital Referral</option>
              </select>
            </div>

            <select
              value={selectedFacility}
              onChange={(e) => setSelectedFacility(e.target.value)}
              className="text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2"
            >
              <option value="ALL">All Facilities ({facilities.length})</option>
              {facilities.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.type})
                </option>
              ))}
            </select>

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2"
            >
              <option value="ALL">All Statuses</option>
              <option value="SUBMITTED">Submitted</option>
              <option value="UNDER_REVIEW">Under Review</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
          <button
            onClick={() => setActiveTab("claims")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "claims"
                ? "bg-rose-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100"
            }`}
          >
            <FileText className="w-4 h-4" />
            1. Master Medical Claims Register ({filteredClaims.length})
          </button>
          <button
            onClick={() => setActiveTab("accidents")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "accidents"
                ? "bg-rose-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100"
            }`}
          >
            <ShieldAlert className="w-4 h-4" />
            2. Workplace Injury &amp; Art. 109 Cases ({accidentClaims.length})
          </button>
          <button
            onClick={() => setActiveTab("facilities")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "facilities"
                ? "bg-rose-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100"
            }`}
          >
            <Building2 className="w-4 h-4" />
            3. Contracted Clinics &amp; Hospitals ({facilities.length})
          </button>
          <button
            onClick={() => setActiveTab("governance")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "governance"
                ? "bg-rose-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100"
            }`}
          >
            <Scale className="w-4 h-4" />
            4. Labour Proc. Part Seven &amp; 5-Tier Governance
          </button>
        </div>

        {/* TAB 1: CLAIMS */}
        {activeTab === "claims" && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/70 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                    <th className="py-3.5 px-4">Claim # &amp; Date</th>
                    <th className="py-3.5 px-4">Employee &amp; Dept</th>
                    <th className="py-3.5 px-4">Health Facility</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4 text-right">Claimed (ETB)</th>
                    <th className="py-3.5 px-4 text-right">Approved (ETB)</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {filteredClaims.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="py-12 text-center text-slate-500"
                      >
                        No Medical Claims match your filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredClaims.map((c) => (
                      <tr
                        key={c.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                      >
                        <td className="py-3.5 px-4">
                          <div className="font-mono font-bold">
                            {c.claimNumber}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {formatDeterministicDate(c.filingDate)}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold">
                            {c.employeeName} ({c.employeeCode})
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {c.department}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div>{c.facilityName}</div>
                          <div className="text-[11px] text-slate-500">
                            {c.facilityType}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-bold">
                          {c.claimType.replace(/_/g, " ")}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono">
                          {c.amountClaimed.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                          })}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          {c.amountApproved.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                          })}
                        </td>
                        <td className="py-3.5 px-4">
                          {getStatusBadge(c.status)}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => setInspectClaim(c)}
                              title="Inspect Claim"
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setPrintClaim(c)}
                              title="Print Form OF/AGA/GS/002"
                              className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300 cursor-pointer"
                            >
                              <Printer className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: WORKPLACE ACCIDENTS */}
        {activeTab === "accidents" && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/70 text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                    <th className="py-3 px-4">Claim # &amp; Incident Date</th>
                    <th className="py-3 px-4">Injured Worker</th>
                    <th className="py-3 px-4">Facility</th>
                    <th className="py-3 px-4">Incident Description</th>
                    <th className="py-3 px-4 text-right">Approved (ETB)</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {accidentClaims.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-10 text-center text-slate-500"
                      >
                        No workplace injury claims logged under Art. 109.
                      </td>
                    </tr>
                  ) : (
                    accidentClaims.map((c) => (
                      <tr
                        key={c.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                      >
                        <td className="py-3 px-4">
                          <div className="font-mono font-bold">
                            {c.claimNumber}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {formatDeterministicDate(c.incidentDate)}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          {c.employeeName} ({c.employeeCode})
                        </td>
                        <td className="py-3 px-4">{c.facilityName}</td>
                        <td className="py-3 px-4 max-w-md">{c.description}</td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-emerald-600">
                          {c.amountApproved.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                          })}
                        </td>
                        <td className="py-3 px-4">{getStatusBadge(c.status)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: FACILITIES */}
        {activeTab === "facilities" && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/70 text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                    <th className="py-3 px-4">Facility Code</th>
                    <th className="py-3 px-4">Institution Name</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Location &amp; Phone</th>
                    <th className="py-3 px-4 text-center">Claims Count</th>
                    <th className="py-3 px-4">Accreditation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {facilities.map((f) => (
                    <tr
                      key={f.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-3 px-4 font-mono font-bold">
                        {f.facilityCode}
                      </td>
                      <td className="py-3 px-4 font-semibold">{f.name}</td>
                      <td className="py-3 px-4">{f.type}</td>
                      <td className="py-3 px-4">
                        {f.location} &bull; {f.contactNumber}
                      </td>
                      <td className="py-3 px-4 text-center font-mono font-bold">
                        {f.claimsCount}
                      </td>
                      <td className="py-3 px-4 font-bold">{f.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: GOVERNANCE */}
        {activeTab === "governance" && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold">
                  Ethiopian Labour Proc. No. 1156/2019 Part Seven (Art. 92 &amp; 109) — 5-Tier OSH &amp; Medical Adjudication
                </h3>
                <p className="text-xs text-slate-500">
                  በአሰሪና ሠራተኛ አዋጅ ቁጥር 1156/2011 መሠረት የሥራ ላይ አደጋ እና የሕክምና ወጪ ማጽደቂያ መዋቅር
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              {[
                {
                  tier: "1. Site HSE / General Service Officer",
                  am: "ያዘጋጀው የደህንነትና ጤና ባለሙያ",
                  desc: "Issues hospital referral slip, documents workplace incident cause & medical receipts.",
                },
                {
                  tier: "2. HR Employee Welfare Head",
                  am: "ያረጋገጠው የሰው ኃይል ክፍል",
                  desc: "Verifies employee active roster eligibility and annual medical subsidy entitlement.",
                },
                {
                  tier: "3. Finance & Payables Manager",
                  am: "የፋይናንስ ገምጋሚ",
                  desc: "Adjudicates approved reimbursement sum against clinic tariff agreements.",
                },
                {
                  tier: "4. Internal Audit Service",
                  am: "የውስጥ ኦዲት ቁጥጥር",
                  desc: "Audits original clinical invoices, diagnosis referrals, and Art. 109 compliance.",
                },
                {
                  tier: "5. Managing Director / CEO",
                  am: "ያጸደቀው ዋና ሥራ አስኪያጅ",
                  desc: "Authorizes major hospitalization, surgery, and injury compensation payouts.",
                },
              ].map((t, i) => (
                <div
                  key={i}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700"
                >
                  <div className="font-bold">{t.tier}</div>
                  <div className="text-[11px] text-rose-700 dark:text-rose-400">
                    {t.am}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    {t.desc}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* INSPECTION MODAL */}
      {inspectClaim && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 print:hidden">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full border border-slate-200 dark:border-slate-700 shadow-2xl">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-mono font-bold text-rose-600">
                  OF/AGA/GS/002 &bull; {inspectClaim.claimType}
                </span>
                <h3 className="text-lg font-black">
                  {inspectClaim.claimNumber} — {inspectClaim.employeeName}
                </h3>
              </div>
              <button
                onClick={() => setInspectClaim(null)}
                className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <div>
                  <div className="text-slate-500">Health Facility</div>
                  <div className="font-bold">{inspectClaim.facilityName}</div>
                </div>
                <div>
                  <div className="text-slate-500">Claimed / Approved</div>
                  <div className="font-mono font-bold text-emerald-600">
                    {inspectClaim.amountClaimed.toLocaleString()} /{" "}
                    {inspectClaim.amountApproved.toLocaleString()} ETB
                  </div>
                </div>
              </div>
              <p className="p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                {inspectClaim.description}
              </p>
              <div className="flex justify-end">
                <button
                  onClick={() => {
                    setPrintClaim(inspectClaim);
                    setInspectClaim(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-rose-600 text-white font-bold flex items-center gap-2 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  Print Official Medical Voucher
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* OFFICIAL DUAL-LANGUAGE PRINT MODAL */}
      {printClaim && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 overflow-y-auto print:static print:bg-white print:p-0">
          <div className="bg-white text-slate-900 rounded-2xl max-w-4xl w-full p-8 shadow-2xl print:shadow-none print:rounded-none print:max-w-none print:p-4">
            <div className="flex justify-end gap-2 mb-4 print:hidden">
              <button
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Print Certificate
              </button>
              <button
                onClick={() => setPrintClaim(null)}
                className="px-4 py-2 rounded-xl bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="border-2 border-slate-900 p-4 space-y-4">
              <div className="flex items-center justify-between border-b-2 border-slate-900 pb-3">
                <div className="flex items-center gap-3">
                  <CompanyLogo size="md" />
                  <div>
                    <div className="text-base font-black">
                      {settings?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ"}
                    </div>
                    <div className="text-sm font-bold text-slate-700 uppercase">
                      {settings?.companyNameEn || "TNT CONSTRUCTION & TRADING"}
                    </div>
                  </div>
                </div>
                <div className="text-right text-[11px] font-mono">
                  <div className="font-bold">Form: OF/AGA/GS/002</div>
                  <div>Model: MODEL OSH-01</div>
                  <div>Claim: {printClaim.claimNumber}</div>
                </div>
              </div>

              <div className="text-center py-2 bg-slate-100 border border-slate-300">
                <h2 className="text-sm font-black uppercase">
                  MEDICAL CLAIM &amp; WORKPLACE INJURY ADJUDICATION VOUCHER
                </h2>
                <p className="text-xs font-bold text-slate-700">
                  የሠራተኛ የሕክምና ወጪ እና የሥራ ላይ አደጋ ማካካሻ ማረጋገጫ ሰነድ (Proc. 1156/2019)
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs border-b border-slate-300 pb-3">
                <div>
                  <b>Employee / ሠራተኛ:</b> {printClaim.employeeName} (
                  {printClaim.employeeCode})
                </div>
                <div>
                  <b>Department:</b> {printClaim.department}
                </div>
                <div>
                  <b>Health Facility:</b> {printClaim.facilityName} (
                  {printClaim.facilityType})
                </div>
                <div>
                  <b>Claim Type &amp; Status:</b> {printClaim.claimType} &bull;{" "}
                  {printClaim.status}
                </div>
                <div>
                  <b>Incident Date:</b>{" "}
                  {formatDeterministicDate(printClaim.incidentDate)}
                </div>
                <div>
                  <b>Filing Date:</b>{" "}
                  {formatDeterministicDate(printClaim.filingDate)}
                </div>
              </div>

              <table className="w-full text-xs border-collapse font-mono">
                <tbody>
                  <tr>
                    <td className="border border-slate-300 p-2 font-sans">
                      Clinical Summary / የሕክምና ዝርዝር
                    </td>
                    <td className="border border-slate-300 p-2 font-sans">
                      {printClaim.description}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-300 p-2 font-sans">
                      Total Amount Claimed / የተጠየቀ ገንዘብ
                    </td>
                    <td className="border border-slate-300 p-2 text-right">
                      {printClaim.amountClaimed.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                      })}{" "}
                      ETB
                    </td>
                  </tr>
                  <tr className="bg-rose-50 font-bold">
                    <td className="border border-slate-400 p-2 font-sans">
                      APPROVED REIMBURSEMENT / የጸደቀ ክፍያ
                    </td>
                    <td className="border border-slate-400 p-2 text-right">
                      {printClaim.amountApproved.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                      })}{" "}
                      ETB
                    </td>
                  </tr>
                </tbody>
              </table>

              <div className="grid grid-cols-5 gap-2 text-[10px]">
                {[
                  { role: "1. HSE / Clinic", am: "ያዘጋጀው" },
                  { role: "2. HR Welfare", am: "ያረጋገጠው" },
                  { role: "3. Finance Mgr", am: "ፋይናንስ" },
                  { role: "4. Internal Audit", am: "ኦዲት" },
                  { role: "5. Managing Dir.", am: "ዋና ሥራ አስኪያጅ" },
                ].map((sig, i) => (
                  <div key={i} className="border border-slate-400 p-2">
                    <div className="font-bold">{sig.role}</div>
                    <div className="text-slate-500">{sig.am}</div>
                    <div className="mt-6 border-t border-slate-400 pt-1 text-slate-500">
                      Sign / Date
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

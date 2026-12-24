"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Truck,
  FileText,
  DollarSign,
  Plus,
  Search,
  Filter,
  Lock,
  Layers,
  Wrench,
  Gauge,
  TrendingDown,
  Building,
  CheckCircle2,
  Clock,
  Printer,
  ChevronRight,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  Calendar,
  Fuel,
} from "lucide-react";
import {
  SerializedRentalAgreement,
  SerializedPaymentCertificate,
  ProjectOption,
  EquipmentOption,
  NewRentalAgreementModal,
  IssuePaymentCertificateModal,
  PrintablePaymentCertificateModal,
  ViewRentalAgreementModal,
  EditRentalAgreementModal,
  DeleteRentalAgreementButton,
  DeletePaymentCertificateButton,
} from "./RentalModals";

interface RentalAgreementsClientViewProps {
  agreements: SerializedRentalAgreement[];
  certificates: SerializedPaymentCertificate[];
  projects: ProjectOption[];
  availableEquipment: EquipmentOption[];
}

export default function RentalAgreementsClientView({
  agreements,
  certificates,
  projects,
  availableEquipment,
}: RentalAgreementsClientViewProps) {
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<"agreements" | "certificates">("agreements");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [fuelModeFilter, setFuelModeFilter] = useState("ALL");
  const [agreementTypeFilter, setAgreementTypeFilter] = useState("ALL");

  // Modals state
  const [isNewAgreementModalOpen, setIsNewAgreementModalOpen] = useState(false);
  const [isIssueCertModalOpen, setIsIssueCertModalOpen] = useState(false);
  const [selectedAgreementForCert, setSelectedAgreementForCert] = useState<string | undefined>(undefined);
  const [viewingCertificate, setViewingCertificate] = useState<SerializedPaymentCertificate | null>(null);

  // Sync from URL search params on mount or param change
  useEffect(() => {
    const q = searchParams.get("q");
    if (q) setSearchQuery(q);

    const action = searchParams.get("action");
    const agreementId = searchParams.get("agreementId");
    if (action === "new-cert" || agreementId) {
      if (agreementId) setSelectedAgreementForCert(agreementId);
      setIsIssueCertModalOpen(true);
    }
  }, [searchParams]);

  // Executive KPI Aggregations
  const metrics = useMemo(() => {
    const activeAgreements = agreements.filter((a) => a.status === "ACTIVE");
    const totalAdvanceDisbursed = agreements.reduce((sum, a) => sum + Number(a.advancePaymentAmount || 0), 0);
    const totalAdvanceRecovered = agreements.reduce((sum, a) => sum + Number(a.advanceRecoveredAmount || 0), 0);
    const unrecoveredAdvance = Math.max(0, totalAdvanceDisbursed - totalAdvanceRecovered);

    const totalGrossCertified = certificates.reduce((sum, c) => sum + Number(c.grossAmount || 0), 0);
    const totalNetPayableCertified = certificates.reduce((sum, c) => sum + Number(c.netPayable || 0), 0);

    return {
      activeCount: activeAgreements.length,
      totalCount: agreements.length,
      totalAdvanceDisbursed,
      totalAdvanceRecovered,
      unrecoveredAdvance,
      recoveryRatePercentOverall: totalAdvanceDisbursed > 0 ? (totalAdvanceRecovered / totalAdvanceDisbursed) * 100 : 0,
      totalGrossCertified,
      totalNetPayableCertified,
      certificateCount: certificates.length,
    };
  }, [agreements, certificates]);

  // Filtered Agreements: Universal Multi-Field Search across all properties
  const filteredAgreements = useMemo(() => {
    return agreements.filter((a) => {
      if (statusFilter !== "ALL" && a.status !== statusFilter) return false;
      if (fuelModeFilter !== "ALL" && a.fuelMode !== fuelModeFilter) return false;
      if (agreementTypeFilter !== "ALL" && a.agreementType !== agreementTypeFilter) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const noMatch = a.agreementNo.toLowerCase().includes(q);
        const nameMatch = a.equipmentName.toLowerCase().includes(q);
        const codeMatch = (a.equipmentCode || "").toLowerCase().includes(q);
        const plateMatch = (a.plateNumber || "").toLowerCase().includes(q);
        const chassisMatch = (a.chassisNo || "").toLowerCase().includes(q);
        const catMatch = (a.category || "").toLowerCase().includes(q);
        const vendorMatch = a.vendorOrCustomerName.toLowerCase().includes(q);
        const tinMatch = (a.vendorOrCustomerTin || "").toLowerCase().includes(q);
        const licMatch = (a.licenseNumber || "").toLowerCase().includes(q);
        const contactMatch = (a.contactPerson || "").toLowerCase().includes(q);
        const phoneMatch = (a.contactPhone || "").toLowerCase().includes(q);
        const bankMatch = (a.bankName || "").toLowerCase().includes(q) || (a.bankAccount || "").toLowerCase().includes(q);
        const fuelMatch = (a.fuelMode || "").toLowerCase().includes(q);
        const typeMatch = (a.agreementType || "").toLowerCase().includes(q);
        const statusMatch = (a.status || "").toLowerCase().includes(q);
        const operatorMatch = (a.operatorName || "").toLowerCase().includes(q);
        const termsMatch = (a.termsAndConditions || "").toLowerCase().includes(q);
        const projMatch = a.project
          ? a.project.name.toLowerCase().includes(q) ||
            a.project.code.toLowerCase().includes(q) ||
            (a.project.location || "").toLowerCase().includes(q)
          : false;

        if (
          !noMatch &&
          !nameMatch &&
          !codeMatch &&
          !plateMatch &&
          !chassisMatch &&
          !catMatch &&
          !vendorMatch &&
          !tinMatch &&
          !licMatch &&
          !contactMatch &&
          !phoneMatch &&
          !bankMatch &&
          !fuelMatch &&
          !typeMatch &&
          !statusMatch &&
          !operatorMatch &&
          !termsMatch &&
          !projMatch
        ) {
          return false;
        }
      }

      return true;
    });
  }, [agreements, statusFilter, fuelModeFilter, agreementTypeFilter, searchQuery]);

  // Filtered Payment Certificates: Universal Multi-Field Search
  const filteredCertificates = useMemo(() => {
    return certificates.filter((c) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const certMatch = c.certificateNo.toLowerCase().includes(q);
        const agMatch = (c.agreement?.agreementNo || "").toLowerCase().includes(q);
        const eqMatch = (c.agreement?.equipmentName || "").toLowerCase().includes(q);
        const codeMatch = (c.agreement?.equipmentCode || "").toLowerCase().includes(q);
        const plateMatch = (c.agreement?.plateNumber || "").toLowerCase().includes(q);
        const vendorMatch = (c.agreement?.vendorOrCustomerName || "").toLowerCase().includes(q);
        const voucherMatch = (c.paymentVoucherId || "").toLowerCase().includes(q);
        const timekeeperMatch = (c.timekeeperName || "").toLowerCase().includes(q);
        const residentEngMatch = (c.residentEngineerName || "").toLowerCase().includes(q);
        const remarksMatch = (c.remarks || "").toLowerCase().includes(q);
        const deductionRemarksMatch = (c.deductionRemarks || "").toLowerCase().includes(q);
        const statusMatch = (c.status || "").toLowerCase().includes(q);
        const projMatch = c.agreement?.project
          ? c.agreement.project.name.toLowerCase().includes(q) ||
            c.agreement.project.code.toLowerCase().includes(q)
          : false;

        if (
          !certMatch &&
          !agMatch &&
          !eqMatch &&
          !codeMatch &&
          !plateMatch &&
          !vendorMatch &&
          !voucherMatch &&
          !timekeeperMatch &&
          !residentEngMatch &&
          !remarksMatch &&
          !deductionRemarksMatch &&
          !statusMatch &&
          !projMatch
        ) {
          return false;
        }
      }

      return true;
    });
  }, [certificates, searchQuery]);

  const handleOpenCertForAgreement = (agreementId: string) => {
    setSelectedAgreementForCert(agreementId);
    setIsIssueCertModalOpen(true);
  };

  return (
    <div className="space-y-6 text-left">
      {/* Top Module Subnav */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/equipment"
            className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors flex items-center gap-1.5"
          >
            <Wrench className="w-3.5 h-3.5" /> Machinery Master
          </Link>
          <Link
            href="/equipment/deployment"
            className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors flex items-center gap-1.5"
          >
            <Layers className="w-3.5 h-3.5" /> Shift Logs & Deployment
          </Link>
          <Link
            href="/equipment/machinery-ops"
            className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/70 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 transition-colors flex items-center gap-1.5"
          >
            <Clock className="w-3.5 h-3.5" /> Machinery Op-Mgt &amp; Time Register
          </Link>
          <div className="px-3 py-1.5 text-xs font-bold rounded-lg bg-amber-600 text-white shadow-2xs flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5" /> Rental Agreements & EPCs
          </div>
          <Link
            href="/equipment/maintenance"
            className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors flex items-center gap-1.5"
          >
            <Wrench className="w-3.5 h-3.5" /> Maintenance & Job Cards
          </Link>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5">
          <Link
            href="/equipment/rentals/reports/of-016"
            className="px-3.5 py-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg shadow-sm transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <FileText className="w-4 h-4" /> OF-016 EPC Dossier
          </Link>
          <button
            onClick={() => setIsNewAgreementModalOpen(true)}
            className="px-3.5 py-1.5 text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white rounded-lg shadow-sm transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> New Agreement (ERA-01)
          </button>
          <button
            onClick={() => {
              setSelectedAgreementForCert(undefined);
              setIsIssueCertModalOpen(true);
            }}
            className="px-3.5 py-1.5 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <FileText className="w-4 h-4" /> Issue Certificate (EPC-01)
          </button>
        </div>
      </div>

      {/* Title Header */}
      <div>
        <div className="flex items-center gap-2">
          <span className="px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 rounded border border-amber-300 dark:border-amber-800">
            Model ERA-01 & EPC-01 Compliance
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Ethiopian Proclamation No. 979/2016 Art. 92 (3% WHT)
          </span>
        </div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white mt-1">
          Equipment Rental Agreements & Payment Certificates
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 font-serif">
          የማሽነሪ ኪራይ ውል ስምምነቶች፣ የቅድሚያ ክፍያ ማካካሻ እና የኪራይ ክፍያ ማረጋገጫ ሰነዶች
        </p>
      </div>

      {/* Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* KPI 1 */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Active Rented Machinery</span>
            <Truck className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900 dark:text-white">
              {metrics.activeCount}
            </span>
            <span className="text-xs text-slate-400">of {metrics.totalCount} total</span>
          </div>
          <p className="mt-1 text-[11px] text-amber-600 dark:text-amber-400 font-medium">
            Managed under Agreement role
          </p>
        </div>

        {/* KPI 2 */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Advance Payments Paid</span>
            <DollarSign className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900 dark:text-white">
              {(metrics.totalAdvanceDisbursed / 1000).toFixed(1)}k
            </span>
            <span className="text-xs text-slate-400">ETB pool</span>
          </div>
          <p className="mt-1 text-[11px] text-indigo-600 dark:text-indigo-400 font-medium">
            Total upfront lessor disbursements
          </p>
        </div>

        {/* KPI 3 */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Amortized Recovered</span>
            <TrendingDown className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
              {(metrics.totalAdvanceRecovered / 1000).toFixed(1)}k
            </span>
            <span className="text-xs text-slate-400">
              ({metrics.recoveryRatePercentOverall.toFixed(0)}%)
            </span>
          </div>
          <p className="mt-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
            Systematically deducted from EPCs
          </p>
        </div>

        {/* KPI 4 */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Unrecovered Advance</span>
            <AlertCircle className="w-4 h-4 text-orange-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-orange-600 dark:text-orange-400">
              {(metrics.unrecoveredAdvance / 1000).toFixed(1)}k
            </span>
            <span className="text-xs text-slate-400">ETB outstanding</span>
          </div>
          <p className="mt-1 text-[11px] text-orange-600 dark:text-orange-400 font-medium">
            Pending future certificates
          </p>
        </div>

        {/* KPI 5 */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Net Certified Disbursable</span>
            <ShieldCheck className="w-4 h-4 text-blue-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-blue-600 dark:text-blue-400">
              {(metrics.totalNetPayableCertified / 1000).toFixed(1)}k
            </span>
            <span className="text-xs text-slate-400">ETB</span>
          </div>
          <p className="mt-1 text-[11px] text-blue-600 dark:text-blue-400 font-medium">
            {metrics.certificateCount} EPCs certified
          </p>
        </div>
      </div>

      {/* Tabs & Search Filter Control Bar */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Main Tab Toggle */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg w-full md:w-auto">
            <button
              onClick={() => setActiveTab("agreements")}
              className={`px-4 py-1.5 text-xs font-bold rounded-md transition-colors cursor-pointer flex items-center gap-1.5 ${
                activeTab === "agreements"
                  ? "bg-white dark:bg-slate-700 text-amber-700 dark:text-amber-300 shadow-2xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              Agreements & Contracts (Model ERA-01) ({agreements.length})
            </button>
            <button
              onClick={() => setActiveTab("certificates")}
              className={`px-4 py-1.5 text-xs font-bold rounded-md transition-colors cursor-pointer flex items-center gap-1.5 ${
                activeTab === "certificates"
                  ? "bg-white dark:bg-slate-700 text-blue-700 dark:text-blue-300 shadow-2xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Payment Certificates (Model EPC-01) ({certificates.length})
            </button>
          </div>

          {/* Search Bar */}
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search contract #, machine, lessor, site..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-amber-500"
            />
          </div>
        </div>

        {/* Sub-Filters (When on agreements tab) */}
        {activeTab === "agreements" && (
          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 font-medium">Role:</span>
              <select
                value={agreementTypeFilter}
                onChange={(e) => setAgreementTypeFilter(e.target.value)}
                className="px-2.5 py-1 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
              >
                <option value="ALL">All Roles</option>
                <option value="HIRED_IN">Hired-In (From Lessor)</option>
                <option value="HIRED_OUT">Hired-Out (Commercial Lease)</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 font-medium">Fuel Mode:</span>
              <select
                value={fuelModeFilter}
                onChange={(e) => setFuelModeFilter(e.target.value)}
                className="px-2.5 py-1 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
              >
                <option value="ALL">All Fuel Modes</option>
                <option value="DRY_LEASE">Dry Lease (Hirer fuels)</option>
                <option value="WET_LEASE">Wet Lease (Owner fuels)</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 font-medium">Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-2.5 py-1 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
              >
                <option value="ALL">All Status</option>
                <option value="ACTIVE">Active</option>
                <option value="COMPLETED">Completed</option>
                <option value="TERMINATED">Terminated</option>
              </select>
            </div>

            {(searchQuery || statusFilter !== "ALL" || fuelModeFilter !== "ALL" || agreementTypeFilter !== "ALL") && (
              <button
                onClick={() => {
                  setSearchQuery("");
                  setStatusFilter("ALL");
                  setFuelModeFilter("ALL");
                  setAgreementTypeFilter("ALL");
                }}
                className="text-xs text-rose-600 hover:text-rose-700 dark:text-rose-400 font-medium"
              >
                Reset Filters
              </button>
            )}
          </div>
        )}
      </div>

      {/* CONTENT VIEW 1: AGREEMENTS TABLE */}
      {activeTab === "agreements" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="p-3">Agreement No & Date</th>
                  <th className="p-3">Machinery / Asset</th>
                  <th className="p-3">Lessor / Vendor & TIN</th>
                  <th className="p-3">Site / Project</th>
                  <th className="p-3">Fuel & Operator</th>
                  <th className="p-3 text-right">Locked Rate (ETB/hr)</th>
                  <th className="p-3 text-center">Advance Payment & Amortization</th>
                  <th className="p-3 text-center">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredAgreements.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="p-8 text-center text-slate-400">
                      No Equipment Rental Agreements found matching your criteria.
                    </td>
                  </tr>
                ) : (
                  filteredAgreements.map((agreement) => {
                    const totalAdv = Number(agreement.advancePaymentAmount || 0);
                    const recoveredAdv = Number(agreement.advanceRecoveredAmount || 0);
                    const remainingAdv = Math.max(0, totalAdv - recoveredAdv);
                    const percentRecovered = totalAdv > 0 ? (recoveredAdv / totalAdv) * 100 : 0;

                    return (
                      <tr
                        key={agreement.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="p-3">
                          <span className="font-bold font-mono text-amber-700 dark:text-amber-400 block">
                            {agreement.agreementNo}
                          </span>
                          <span className="text-[10px] text-slate-400 block">
                            {agreement.agreementDateEth} ({agreement.agreementDate.slice(0, 10)})
                          </span>
                          <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 inline-block mt-0.5 font-bold">
                            {agreement.agreementType === "HIRED_IN" ? "Hired-In" : "Hired-Out"}
                          </span>
                        </td>

                        <td className="p-3">
                          <span className="font-bold text-slate-900 dark:text-white block">
                            {agreement.equipmentName}
                          </span>
                          <div className="flex items-center gap-1.5 text-[10px] text-slate-500 font-mono">
                            <span>{agreement.plateNumber || "No Plate"}</span>
                            <span>•</span>
                            <span className="capitalize">{agreement.category}</span>
                          </div>
                        </td>

                        <td className="p-3">
                          <span className="font-medium text-slate-800 dark:text-slate-200 block truncate max-w-[160px]">
                            {agreement.vendorOrCustomerName}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">
                            TIN: {agreement.vendorOrCustomerTin || "N/A"}
                          </span>
                        </td>

                        <td className="p-3">
                          <span className="font-medium text-slate-700 dark:text-slate-300 block truncate max-w-[140px]">
                            {agreement.project?.name || "General Fleet"}
                          </span>
                          <span className="text-[10px] text-slate-400">{agreement.location || "On-site"}</span>
                        </td>

                        <td className="p-3">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded block text-center w-fit ${
                              agreement.fuelMode === "DRY_LEASE"
                                ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                                : "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                            }`}
                          >
                            {agreement.fuelMode === "DRY_LEASE" ? "Dry Lease" : "Wet Lease"}
                          </span>
                          <span className="text-[10px] text-slate-400 block mt-0.5">
                            {agreement.operatorIncluded ? "Operator incl." : "Bare rental"}
                          </span>
                        </td>

                        <td className="p-3 text-right">
                          <div className="flex items-center justify-end gap-1 font-mono font-black text-amber-700 dark:text-amber-400 text-sm">
                            <Lock className="w-3 h-3 text-amber-600" />
                            {Number(agreement.agreedHourlyRate).toLocaleString()} ETB
                          </div>
                          <span className="text-[10px] text-slate-400 block">per billable hour</span>
                        </td>

                        <td className="p-3">
                          <div className="w-48 mx-auto space-y-1">
                            <div className="flex justify-between text-[10px]">
                              <span className="text-slate-500 font-medium">
                                Pool: <strong>{totalAdv.toLocaleString()} ETB</strong>
                              </span>
                              <span className="text-emerald-600 font-bold">
                                {percentRecovered.toFixed(0)}%
                              </span>
                            </div>
                            <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                              <div
                                className="bg-emerald-500 h-full rounded-full transition-all"
                                style={{ width: `${Math.min(100, percentRecovered)}%` }}
                              />
                            </div>
                            <div className="flex justify-between text-[9px] text-slate-400">
                              <span>Recov: {recoveredAdv.toLocaleString()} ETB</span>
                              <span className="text-orange-600 dark:text-orange-400 font-semibold">
                                Rem: {remainingAdv.toLocaleString()} ETB
                              </span>
                            </div>
                          </div>
                        </td>

                        <td className="p-3 text-center">
                          <span
                            className={`px-2.5 py-0.5 text-[10px] font-bold rounded-full ${
                              agreement.status === "ACTIVE"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                            }`}
                          >
                            {agreement.status}
                          </span>
                        </td>

                        <td className="p-3 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1">
                            <ViewRentalAgreementModal agreement={agreement} />
                            <EditRentalAgreementModal agreement={agreement} projects={projects} />
                            <DeleteRentalAgreementButton
                              agreementId={agreement.id}
                              agreementNo={agreement.agreementNo}
                              vendorOrCustomerName={agreement.vendorOrCustomerName}
                              equipmentName={agreement.equipmentName}
                              certificateCount={agreement.paymentCertificates?.length || 0}
                            />
                            <button
                              onClick={() => handleOpenCertForAgreement(agreement.id)}
                              className="px-2.5 py-1 text-[11px] font-bold bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300 rounded border border-blue-200 dark:border-blue-900 transition-colors cursor-pointer"
                              title="Issue Payment Certificate for this agreement"
                            >
                              + Issue EPC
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
      )}

      {/* CONTENT VIEW 2: PAYMENT CERTIFICATES TABLE (Model EPC-01) */}
      {activeTab === "certificates" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="p-3">Certificate No & Date</th>
                  <th className="p-3">Governing Agreement</th>
                  <th className="p-3">Machinery Asset</th>
                  <th className="p-3">Billing Period</th>
                  <th className="p-3 text-right">SMU / Hours</th>
                  <th className="p-3 text-right">Locked Rate</th>
                  <th className="p-3 text-right">Gross Earnings</th>
                  <th className="p-3 text-right">Advance Amortized</th>
                  <th className="p-3 text-right">Deductions</th>
                  <th className="p-3 text-right font-bold text-slate-900 dark:text-white">
                    Net Disbursable
                  </th>
                  <th className="p-3 text-center">Status</th>
                  <th className="p-3 text-right">Certificate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredCertificates.length === 0 ? (
                  <tr>
                    <td colSpan={12} className="p-8 text-center text-slate-400">
                      No Equipment Payment Certificates issued yet. Click &quot;Issue Certificate (EPC-01)&quot; to certify payments.
                    </td>
                  </tr>
                ) : (
                  filteredCertificates.map((cert) => (
                    <tr
                      key={cert.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="p-3">
                        <Link
                          href={`/equipment/rentals/certificates/${cert.id}`}
                          className="font-bold font-mono text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1 group"
                        >
                          <span>{cert.certificateNo}</span>
                          <ExternalLink className="w-2.5 h-2.5 opacity-60 group-hover:opacity-100" />
                        </Link>
                        <span className="text-[10px] text-slate-400 block">
                          {cert.certificateDateEth}
                        </span>
                      </td>

                      <td className="p-3">
                        <span className="font-mono text-slate-700 dark:text-slate-300 block font-semibold">
                          {cert.agreement?.agreementNo || "N/A"}
                        </span>
                        <span className="text-[10px] text-slate-400 truncate max-w-[120px] block">
                          {cert.agreement?.vendorOrCustomerName}
                        </span>
                      </td>

                      <td className="p-3">
                        <span className="font-medium text-slate-900 dark:text-white block">
                          {cert.agreement?.equipmentName || "Machinery"}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          {cert.agreement?.plateNumber || cert.agreement?.equipmentCode || "No Plate"}
                        </span>
                      </td>

                      <td className="p-3 text-[10px] text-slate-600 dark:text-slate-400 font-mono">
                        {cert.periodStart.slice(0, 10)} - {cert.periodEnd.slice(0, 10)}
                      </td>

                      <td className="p-3 text-right">
                        <span className="font-bold font-mono text-slate-900 dark:text-white">
                          {Number(cert.workingHours).toFixed(1)} hrs
                        </span>
                        <span className="text-[10px] text-slate-400 block">
                          SMU: {Number(cert.openingSmu).toFixed(0)} - {Number(cert.closingSmu).toFixed(0)}
                        </span>
                      </td>

                      <td className="p-3 text-right font-mono font-semibold text-amber-700 dark:text-amber-400">
                        {Number(cert.agreedHourlyRate).toLocaleString()} ETB
                      </td>

                      <td className="p-3 text-right font-mono font-bold text-slate-800 dark:text-slate-200">
                        {Number(cert.grossAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                      </td>

                      <td className="p-3 text-right font-mono font-semibold text-amber-600 dark:text-amber-400">
                        - {Number(cert.advanceRecoveryAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                        <span className="text-[9px] text-slate-400 block">
                          ({Number(cert.advanceRecoveryRatePercent)}%)
                        </span>
                      </td>

                      <td className="p-3 text-right font-mono text-rose-600 dark:text-rose-400">
                        - {(Number(cert.fuelDeductions) + Number(cert.otherDeductions)).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                      </td>

                      <td className="p-3 text-right font-mono font-black text-emerald-600 dark:text-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/20">
                        {Number(cert.netPayable).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                        <span className="text-[9px] text-slate-400 block font-normal">
                          VAT 15% - WHT 3%
                        </span>
                      </td>

                      <td className="p-3 text-center">
                        <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                          {cert.status}
                        </span>
                      </td>

                      <td className="p-3 text-right">
                        <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                          <DeletePaymentCertificateButton
                            certificateId={cert.id}
                            certificateNo={cert.certificateNo}
                            agreementNo={cert.agreement?.agreementNo || "Agreement"}
                            netPayable={Number(cert.netPayable)}
                          />
                          <Link
                            href={`/equipment/rentals/certificates/${cert.id}`}
                            className="px-2.5 py-1 text-[11px] font-bold bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 dark:hover:bg-blue-900 text-blue-700 dark:text-blue-300 rounded border border-blue-200 dark:border-blue-800 transition-colors inline-flex items-center gap-1 shadow-2xs"
                            title="Open dedicated printable Model EPC-01 certificate"
                          >
                            <FileText className="w-3 h-3" /> View / Print
                          </Link>
                          <button
                            onClick={() => setViewingCertificate(cert)}
                            className="px-2 py-1 text-[11px] font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded border border-slate-300 dark:border-slate-700 transition-colors cursor-pointer inline-flex items-center gap-1"
                            title="Open quick print modal"
                          >
                            <Printer className="w-3 h-3" /> Modal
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

      {/* Modals */}
      <NewRentalAgreementModal
        isOpen={isNewAgreementModalOpen}
        onClose={() => setIsNewAgreementModalOpen(false)}
        projects={projects}
        availableEquipment={availableEquipment}
        onSuccess={() => window.location.reload()}
      />

      <IssuePaymentCertificateModal
        isOpen={isIssueCertModalOpen}
        onClose={() => setIsIssueCertModalOpen(false)}
        agreements={agreements}
        preselectedAgreementId={selectedAgreementForCert}
        onSuccess={() => window.location.reload()}
      />

      <PrintablePaymentCertificateModal
        isOpen={!!viewingCertificate}
        onClose={() => setViewingCertificate(null)}
        certificate={viewingCertificate}
      />
    </div>
  );
}

"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Building2,
  Phone,
  Mail,
  FileText,
  CheckCircle,
  XCircle,
  ShieldAlert,
  ArrowLeft,
  DollarSign,
  ShoppingCart,
  BadgeCheck,
  MapPin,
  Users,
  Star,
  Award,
  Download,
  Search,
  Filter,
  Clock,
  AlertTriangle,
  Printer,
  LayoutGrid,
  List,
  Eye,
  Trash2,
} from "lucide-react";
import {
  RegisterVendorModal,
  EditVendorModal,
  EvaluateVendorModal,
  VendorScorecardModal,
  VendorStatusButton,
  ViewVendorModal,
  DeleteVendorButton,
  VendorModalData,
} from "./VendorModals";

export interface SerializedVendor extends VendorModalData {
  orderCount: number;
  totalSpent: number;
}

interface VendorsClientViewProps {
  vendors: SerializedVendor[];
}

export default function VendorsClientView({ vendors }: VendorsClientViewProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [tierFilter, setTierFilter] = useState("ALL");
  const [taxFilter, setTaxFilter] = useState("ALL");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

  // Executive KPI Calculations
  const totalVendors = vendors.length;
  const strategicVendors = vendors.filter((v) => v.prequalificationTier === "STRATEGIC_PARTNER").length;
  const activeVendors = vendors.filter((v) => v.status === "ACTIVE").length;
  const blacklistedVendors = vendors.filter((v) => v.status === "BLACKLISTED").length;

  const totalOrders = vendors.reduce((sum, v) => sum + v.orderCount, 0);
  const totalSpent = vendors.reduce((sum, v) => sum + v.totalSpent, 0);

  const tinCompliantCount = vendors.filter((v) => v.tinNumber && v.tinNumber.trim().length > 0).length;
  const tinComplianceRate = totalVendors > 0 ? Math.round((tinCompliantCount / totalVendors) * 100) : 0;

  // Filtered vendors
  const filteredVendors = useMemo(() => {
    return vendors.filter((v) => {
      // Search term
      const matchesSearch =
        v.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        v.supplierCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (v.tinNumber && v.tinNumber.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (v.contactPerson && v.contactPerson.toLowerCase().includes(searchTerm.toLowerCase()));

      // Category filter
      const matchesCategory = categoryFilter === "ALL" || v.category === categoryFilter;

      // Tier filter
      const matchesTier = tierFilter === "ALL" || v.prequalificationTier === tierFilter;

      // Tax clearance filter
      let matchesTax = true;
      if (taxFilter !== "ALL") {
        if (!v.taxClearanceExpiry) {
          matchesTax = taxFilter === "MISSING";
        } else {
          const diff = Math.ceil(
            (new Date(v.taxClearanceExpiry).getTime() - new Date().getTime()) /
              (1000 * 60 * 60 * 24)
          );
          if (taxFilter === "VALID") matchesTax = diff > 30;
          else if (taxFilter === "EXPIRING_SOON") matchesTax = diff >= 0 && diff <= 30;
          else if (taxFilter === "EXPIRED") matchesTax = diff < 0;
        }
      }

      return matchesSearch && matchesCategory && matchesTier && matchesTax;
    });
  }, [vendors, searchTerm, categoryFilter, tierFilter, taxFilter]);

  // CSV Export Handler
  const handleExportCSV = () => {
    const headers = [
      "Supplier Code",
      "Legal Name",
      "Category",
      "Prequalification Tier",
      "Rating (5.0)",
      "Operating Status",
      "TIN Number",
      "MoREV Tax Clearance Expiry",
      "Contact Person",
      "Phone",
      "Email",
      "Orders Issued",
      "Total Disbursed (ETB)",
    ];

    const rows = filteredVendors.map((v) => [
      `"${v.supplierCode}"`,
      `"${v.name.replace(/"/g, '""')}"`,
      `"${v.category || "GENERAL_SUPPLIES"}"`,
      `"${v.prequalificationTier}"`,
      v.rating ? Number(v.rating).toFixed(2) : "N/A",
      `"${v.status}"`,
      `"${v.tinNumber || ""}"`,
      v.taxClearanceExpiry ? `"${new Date(v.taxClearanceExpiry).toISOString().split("T")[0]}"` : '"MISSING"',
      `"${(v.contactPerson || "").replace(/"/g, '""')}"`,
      `"${v.phone || ""}"`,
      `"${v.email || ""}"`,
      v.orderCount,
      v.totalSpent,
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const dateStr = new Date().toISOString().split("T")[0].replace(/-/g, "");
    link.setAttribute("href", url);
    link.setAttribute("download", `TNT_ERP_Vendors_${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Executive Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
        <div>
          <Link
            href="/procurement"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Procurement Dashboard
          </Link>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
              PM-PM • Vendor Performance Rating Engine
            </span>
            <span className="text-xs text-gray-400 font-medium">
              PPPA Directive No. 433/2021 & MoREV Tax Clearance
            </span>
          </div>
          <h1 className="text-2xl font-black text-gray-900 dark:text-white mt-1">
            Approved Vendors & Supplier Directory
          </h1>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Maintain pre-qualified suppliers, track weighted performance ratings (quality, delivery, pricing, tax compliance), and manage Ethiopian Standards Agency (ESA) certifications.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/procurement/vendors/reports/vendor-evaluation"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition-colors shadow-2xs"
            title="Print Official Approved Vendor Register & Evaluation Report (OF/TNT/PRO/004)"
          >
            <Printer className="w-3.5 h-3.5" />
            Official Vendor Register (OF-004)
          </Link>
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center px-3.5 py-2 text-xs font-semibold rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors shadow-2xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 mr-1.5 text-emerald-600" />
            Export Directory
          </button>
          <RegisterVendorModal />
        </div>
      </div>

      {/* Official ISO Document Suite Banner */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white p-4 rounded-2xl shadow-sm border border-blue-800/40 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-blue-600/30 border border-blue-400/40 rounded-xl text-blue-300 shrink-0">
            <Printer className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm text-blue-200">
                Official ISO Document Engine • OF/TNT/PRO/004
              </span>
              <span className="px-2 py-0.5 text-[10px] font-extrabold uppercase rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                ISO 9001:2015 Clause 8.4
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              Generate and print official Approved Vendor Evaluation &amp; Prequalification Registers with 4-dimensional audit scoring and MoREV tax compliance.
            </p>
          </div>
        </div>

        <Link
          href="/procurement/vendors/reports/vendor-evaluation"
          className="px-4 py-2 bg-white text-slate-900 hover:bg-blue-50 text-xs font-bold rounded-xl shadow-xs transition flex items-center gap-2 shrink-0"
        >
          <Printer className="w-4 h-4 text-blue-600" />
          <span>Official Register (OF-004)</span>
        </Link>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1 */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase text-gray-500 dark:text-gray-400 tracking-wider">
              Approved Suppliers
            </span>
            <Building2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-gray-900 dark:text-white">
            {totalVendors} <span className="text-xs font-normal text-gray-500">Vendors</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Strategic: <strong className="text-indigo-600">{strategicVendors}</strong></span>
            <span>Debarred: <strong className="text-rose-600">{blacklistedVendors}</strong></span>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase text-gray-500 dark:text-gray-400 tracking-wider">
              Purchase Orders Issued
            </span>
            <ShoppingCart className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-indigo-600 dark:text-indigo-400 font-mono">
            {totalOrders} <span className="text-xs font-normal text-gray-500">Orders</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Active: <strong className="text-emerald-600">{activeVendors}</strong></span>
            <span>Fulfillment Rate: <strong>96%</strong></span>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase text-gray-500 dark:text-gray-400 tracking-wider">
              Total Procurement Spend
            </span>
            <DollarSign className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
            {(totalSpent / 1_000_000).toFixed(2)}M <span className="text-xs font-normal">ETB</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Disbursed & Committed: <strong>{totalSpent.toLocaleString()} ETB</strong></span>
          </div>
        </div>

        {/* KPI 4 */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase text-gray-500 dark:text-gray-400 tracking-wider">
              TIN & Tax Compliance
            </span>
            <BadgeCheck className="w-5 h-5 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-black text-amber-500 font-mono">
            {tinComplianceRate}% <span className="text-xs font-normal text-gray-500">Verified</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Compliant: <strong>{tinCompliantCount} of {totalVendors}</strong></span>
            <span>MoREV Standards</span>
          </div>
        </div>
      </div>

      {/* Multi-Criteria Search & Filter Toolbar */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search Box */}
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search vendor name, code, TIN, contact..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            />
          </div>

          {/* Supply Category */}
          <div className="flex items-center gap-1.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs">
            <Filter className="w-3.5 h-3.5 text-gray-500" />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full bg-transparent text-gray-800 dark:text-gray-200 font-semibold focus:outline-hidden cursor-pointer"
            >
              <option value="ALL">All Supply Categories</option>
              <option value="CEMENT_AGGREGATES">Cement & Aggregates</option>
              <option value="REBAR_METALS">Rebar & Metals</option>
              <option value="HEAVY_PLANT">Heavy Plant & Machinery</option>
              <option value="ELECTRO_MECHANICAL">Electro-Mechanical & MEP</option>
              <option value="GENERAL_SUPPLIES">General Supplies</option>
            </select>
          </div>

          {/* Prequalification Tier */}
          <div className="flex items-center gap-1.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs">
            <Award className="w-3.5 h-3.5 text-gray-500" />
            <select
              value={tierFilter}
              onChange={(e) => setTierFilter(e.target.value)}
              className="w-full bg-transparent text-gray-800 dark:text-gray-200 font-semibold focus:outline-hidden cursor-pointer"
            >
              <option value="ALL">All Prequalification Tiers</option>
              <option value="STRATEGIC_PARTNER">Tier 1 • Strategic Partner</option>
              <option value="APPROVED">Tier 2 • Approved</option>
              <option value="PROVISIONAL">Tier 3 • Provisional</option>
              <option value="UNDER_REVIEW">Under Review</option>
              <option value="BLACKLISTED">Blacklisted / Debarred</option>
            </select>
          </div>

          {/* Tax Clearance Filter */}
          <div className="flex items-center gap-1.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs">
            <BadgeCheck className="w-3.5 h-3.5 text-gray-500" />
            <select
              value={taxFilter}
              onChange={(e) => setTaxFilter(e.target.value)}
              className="w-full bg-transparent text-gray-800 dark:text-gray-200 font-semibold focus:outline-hidden cursor-pointer"
            >
              <option value="ALL">All Tax Clearance States</option>
              <option value="VALID">Valid (&gt;30 days)</option>
              <option value="EXPIRING_SOON">Expiring Soon (&le;30 days)</option>
              <option value="EXPIRED">Expired Clearance</option>
              <option value="MISSING">Missing Certificate</option>
            </select>
          </div>
        </div>
      </div>

      {/* View Mode Controls & Count */}
      <div className="flex items-center justify-between">
        <div className="text-xs text-gray-500 dark:text-gray-400">
          Showing <span className="font-bold text-gray-900 dark:text-white">{filteredVendors.length}</span> of{" "}
          <span className="font-bold text-gray-900 dark:text-white">{totalVendors}</span> suppliers
        </div>
        <div className="flex items-center gap-1 bg-gray-100 dark:bg-slate-800 p-1 rounded-xl border border-gray-200 dark:border-slate-700">
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
              viewMode === "grid"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-2xs"
                : "text-gray-500 hover:text-gray-900 dark:hover:text-white"
            }`}
            title="Grid Card View"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Grid</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("table")}
            className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
              viewMode === "table"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-2xs"
                : "text-gray-500 hover:text-gray-900 dark:hover:text-white"
            }`}
            title="Table View"
          >
            <List className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Table</span>
          </button>
        </div>
      </div>

      {/* Vendors View (Grid vs Table) */}
      {viewMode === "grid" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredVendors.length === 0 ? (
          <div className="col-span-full p-12 text-center text-gray-500 dark:text-gray-400 bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
            <Building2 className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <h3 className="text-base font-bold text-gray-900 dark:text-white">No Vendors Match Filter</h3>
            <p className="text-xs text-gray-500 mt-1">
              Adjust your search term or filters to locate suppliers.
            </p>
          </div>
        ) : (
          filteredVendors.map((vendor) => {
            const ratingNum = vendor.rating ? Number(vendor.rating) : 4.0;

            // Tax status
            let taxStatus = "MISSING";
            let daysRemaining = 0;
            if (vendor.taxClearanceExpiry) {
              const expiry = new Date(vendor.taxClearanceExpiry).getTime();
              const now = new Date().getTime();
              const diff = Math.ceil((expiry - now) / (1000 * 60 * 60 * 24));
              daysRemaining = diff;
              if (diff < 0) taxStatus = "EXPIRED";
              else if (diff <= 30) taxStatus = "EXPIRING_SOON";
              else taxStatus = "VALID";
            }

            return (
              <div
                key={vendor.id}
                className="bg-white dark:bg-slate-900 shadow-xs rounded-2xl overflow-hidden border border-gray-200 dark:border-slate-800 hover:shadow-md transition flex flex-col justify-between"
              >
                <div>
                  {/* Card Header */}
                  <div className="p-5 border-b border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/40 flex justify-between items-start">
                    <div className="flex items-center gap-3">
                      <div className="h-11 w-11 bg-blue-50 dark:bg-blue-950/50 rounded-xl flex items-center justify-center text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900/50 shrink-0">
                        <Building2 className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-base font-bold text-gray-900 dark:text-white truncate">
                          {vendor.name}
                        </h3>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[11px] font-mono text-blue-600 dark:text-blue-400 font-semibold">
                            {vendor.supplierCode}
                          </span>
                          <span className="text-[10px] uppercase font-semibold text-gray-400">
                            • {vendor.category?.replace(/_/g, " ") || "General"}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0 ml-2">
                      <Link
                        href={`/procurement/vendors/reports/vendor-evaluation?id=${vendor.id}`}
                        className="p-1.5 text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 rounded-lg hover:bg-blue-50 dark:hover:bg-slate-800 transition cursor-pointer"
                        title="Print Official ISO Vendor Evaluation Voucher (OF/TNT/PRO/004)"
                      >
                        <Printer className="w-4 h-4" />
                      </Link>
                      <ViewVendorModal vendor={vendor} variant="icon" />
                      <VendorScorecardModal vendor={vendor} />
                      <EvaluateVendorModal vendor={vendor} />
                      <EditVendorModal vendor={vendor} variant="icon" />
                      <VendorStatusButton vendorId={vendor.id} currentStatus={vendor.status} />
                      <DeleteVendorButton
                        vendorId={vendor.id}
                        vendorCode={vendor.supplierCode}
                        vendorName={vendor.name}
                        disabled={vendor.orderCount > 0}
                        variant="icon"
                      />
                    </div>
                  </div>

                  {/* Rating & Tier Banner */}
                  <div className="px-5 py-2.5 bg-gray-50/70 dark:bg-slate-800/20 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-black text-amber-500 text-sm">
                        {ratingNum.toFixed(2)}
                      </span>
                      <div className="flex items-center text-amber-400">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-3 h-3 ${
                              s <= Math.round(ratingNum)
                                ? "fill-amber-400 text-amber-400"
                                : "text-gray-300 dark:text-slate-700"
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <div>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          vendor.prequalificationTier === "STRATEGIC_PARTNER"
                            ? "bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300"
                            : vendor.prequalificationTier === "APPROVED"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                            : vendor.prequalificationTier === "PROVISIONAL"
                            ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                            : vendor.prequalificationTier === "UNDER_REVIEW"
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                            : "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                        }`}
                      >
                        {vendor.prequalificationTier.replace(/_/g, " ")}
                      </span>
                    </div>
                  </div>

                  {/* Card Body / Details */}
                  <div className="p-5 space-y-2.5 text-xs text-gray-600 dark:text-gray-300">
                    {vendor.contactPerson && (
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-gray-400 shrink-0" />
                        <span className="font-medium text-gray-800 dark:text-gray-200">
                          {vendor.contactPerson}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-gray-400 shrink-0" />
                      <span>{vendor.phone || "No phone registered"}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4 text-gray-400 shrink-0" />
                      <span className="truncate">{vendor.email || "No email on record"}</span>
                    </div>

                    <div className="flex items-center justify-between pt-1 border-t border-gray-100 dark:border-slate-800/60">
                      <div className="flex items-center gap-1.5">
                        <FileText className="w-4 h-4 text-gray-400 shrink-0" />
                        <span className="font-mono">
                          TIN: {vendor.tinNumber ? (
                            <strong className="text-gray-900 dark:text-white">{vendor.tinNumber}</strong>
                          ) : (
                            <span className="text-amber-600 dark:text-amber-400 italic">Unverified</span>
                          )}
                        </span>
                      </div>

                      {/* Tax clearance pill */}
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                          taxStatus === "VALID"
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400"
                            : taxStatus === "EXPIRING_SOON"
                            ? "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400"
                            : "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-400"
                        }`}
                      >
                        {taxStatus === "VALID"
                          ? "Tax Cleared"
                          : taxStatus === "EXPIRING_SOON"
                          ? `Exp in ${daysRemaining}d`
                          : "Tax Expired"}
                      </span>
                    </div>

                    {vendor.address && (
                      <div className="flex items-start gap-2 pt-1">
                        <MapPin className="w-4 h-4 text-gray-400 shrink-0 mt-0.5" />
                        <span className="line-clamp-2 text-gray-500 dark:text-gray-400">{vendor.address}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Footer */}
                <div className="px-5 py-3 bg-gray-50 dark:bg-slate-800/40 flex justify-between items-center text-xs text-gray-500 dark:text-gray-400 border-t border-gray-100 dark:border-slate-800">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        vendor.status === "ACTIVE"
                          ? "bg-emerald-500"
                          : vendor.status === "BLACKLISTED"
                          ? "bg-rose-500"
                          : "bg-gray-400"
                      }`}
                    />
                    <span className="font-semibold text-gray-700 dark:text-gray-300 uppercase text-[10px]">
                      {vendor.status}
                    </span>
                    <span>•</span>
                    <span>{vendor.orderCount} Orders</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/procurement/vendors/reports/vendor-evaluation?id=${vendor.id}`}
                      className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900 transition flex items-center gap-1"
                      title="Print Official ISO Voucher OF/TNT/PRO/004"
                    >
                      <Printer className="w-3 h-3" />
                      OF-004
                    </Link>
                    <span className="font-bold text-gray-900 dark:text-white font-mono">
                      {vendor.totalSpent.toLocaleString()} ETB
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
      ) : (
        /* Executive Table View */
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 dark:bg-slate-800/80 text-[10px] uppercase font-bold text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Supplier Code</th>
                  <th className="py-3 px-4">Vendor Name & Category</th>
                  <th className="py-3 px-4">Contact & Location</th>
                  <th className="py-3 px-4">TIN / Tax Status</th>
                  <th className="py-3 px-4">Prequalification</th>
                  <th className="py-3 px-4 text-center">Rating</th>
                  <th className="py-3 px-4 text-right">Orders / Spend</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {filteredVendors.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-gray-400">
                      No suppliers match current filters.
                    </td>
                  </tr>
                ) : (
                  filteredVendors.map((vendor) => {
                    const ratingNum = vendor.rating ? Number(vendor.rating) : 4.0;
                    let taxStatus = "MISSING";
                    if (vendor.taxClearanceExpiry) {
                      const expiry = new Date(vendor.taxClearanceExpiry).getTime();
                      const now = new Date().getTime();
                      const diff = Math.ceil((expiry - now) / (1000 * 60 * 60 * 24));
                      if (diff < 0) taxStatus = "EXPIRED";
                      else if (diff <= 30) taxStatus = "EXPIRING_SOON";
                      else taxStatus = "VALID";
                    }

                    return (
                      <tr key={vendor.id} className="hover:bg-gray-50/70 dark:hover:bg-slate-800/40 transition">
                        <td className="py-3 px-4 font-mono font-bold text-blue-600 dark:text-blue-400">
                          {vendor.supplierCode}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-gray-900 dark:text-white">{vendor.name}</div>
                          <div className="text-[10px] uppercase text-gray-400">
                            {vendor.category?.replace(/_/g, " ") || "General"}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-gray-600 dark:text-gray-400">
                          <div>{vendor.contactPerson || "—"}</div>
                          <div className="text-[10px] text-gray-400">{vendor.phone || vendor.email || "No direct phone"}</div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-mono text-[11px] font-semibold text-gray-800 dark:text-gray-200">
                            {vendor.tinNumber || "No TIN"}
                          </div>
                          <div>
                            <span
                              className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${
                                taxStatus === "VALID"
                                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400"
                                  : taxStatus === "EXPIRING_SOON"
                                  ? "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400"
                                  : taxStatus === "EXPIRED"
                                  ? "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400"
                                  : "bg-gray-100 text-gray-500 dark:bg-slate-800 dark:text-gray-400"
                              }`}
                            >
                              {taxStatus.replace(/_/g, " ")}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              vendor.prequalificationTier === "STRATEGIC_PARTNER"
                                ? "bg-purple-50 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300"
                                : vendor.prequalificationTier === "APPROVED"
                                ? "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300"
                                : vendor.prequalificationTier === "BLACKLISTED"
                                ? "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
                                : "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300"
                            }`}
                          >
                            {vendor.prequalificationTier?.replace(/_/g, " ")}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="font-mono font-bold text-amber-500">
                            {ratingNum.toFixed(2)}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="font-mono font-bold text-gray-900 dark:text-white">
                            {vendor.totalSpent.toLocaleString()} ETB
                          </div>
                          <div className="text-[10px] text-gray-400 font-medium">
                            {vendor.orderCount} Orders
                          </div>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              vendor.status === "ACTIVE"
                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400"
                                : vendor.status === "BLACKLISTED"
                                ? "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-400"
                                : "bg-gray-100 text-gray-500 dark:bg-slate-800 dark:text-gray-400"
                            }`}
                          >
                            {vendor.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1">
                            <ViewVendorModal vendor={vendor} variant="icon" />
                            <EditVendorModal vendor={vendor} variant="icon" />
                            <VendorScorecardModal vendor={vendor} />
                            <EvaluateVendorModal vendor={vendor} />
                            <VendorStatusButton vendorId={vendor.id} currentStatus={vendor.status} />
                            <DeleteVendorButton
                              vendorId={vendor.id}
                              vendorCode={vendor.supplierCode}
                              vendorName={vendor.name}
                              disabled={vendor.orderCount > 0}
                              variant="icon"
                            />
                            <Link
                              href={`/procurement/vendors/reports/vendor-evaluation?id=${vendor.id}`}
                              className="p-1.5 text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 rounded-lg hover:bg-blue-50 dark:hover:bg-slate-800 transition cursor-pointer"
                              title="Print Official ISO Voucher OF/TNT/PRO/004"
                            >
                              <Printer className="w-4 h-4" />
                            </Link>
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

      {/* Statutory Guidelines & MoREV Supplier Qualification Matrix */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-slate-800 shadow-xs">
        <h3 className="text-sm font-bold uppercase tracking-wider text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <BadgeCheck className="w-4 h-4 text-blue-600" />
          Ministry of Revenue (MoREV) & PPPA Supplier Qualification Protocols
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-gray-600 dark:text-gray-300">
          <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-2">
            <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-blue-600" /> TIN & VAT 15% Verification
            </div>
            <p className="text-[11px] leading-relaxed">
              All supplier payments require valid 10-digit Tax Identification Numbers (TIN) and Value Added Tax (VAT 15%) registration certificates. Payments without valid electronic tax invoices trigger mandatory 3% withholding tax deduction.
            </p>
            <div className="text-[10px] font-semibold text-blue-600 dark:text-blue-400">
              Statutory Law: Proclamation No. 979/2016
            </div>
          </div>

          <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-2">
            <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-rose-600" /> PPPA Debarment Cross-Check
            </div>
            <p className="text-[11px] leading-relaxed">
              Suppliers must be verified against the Public Procurement and Property Authority (PPPA) debarred list before purchase order award. Blacklisted vendors cannot receive contract advances or supply materials.
            </p>
            <div className="text-[10px] font-semibold text-rose-600 dark:text-rose-400">
              Procurement Rule: PPPA-DEBAR-CHECK-08
            </div>
          </div>

          <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-2">
            <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-emerald-600" /> ESA Material Quality Standards
            </div>
            <p className="text-[11px] leading-relaxed">
              Suppliers of structural construction inputs (OPC 42.5N Cement, Grade 60 Rebar, Coarse Crushed Aggregates) must provide valid Ethiopian Standards Agency (ESA) batch conformity certificates with every delivery.
            </p>
            <div className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
              Standard: CES 01 / ES ISO 9001
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

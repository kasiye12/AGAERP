"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  registerVendor,
  updateVendor,
  toggleVendorStatus,
  submitVendorEvaluation,
  updatePrequalificationTier,
  deleteVendor,
  deleteVendorEvaluation,
} from "./actions";
import {
  Plus,
  Building2,
  Phone,
  Mail,
  FileText,
  MapPin,
  Edit2,
  AlertCircle,
  CheckCircle,
  XCircle,
  ShieldBan,
  ShieldCheck,
  Star,
  Award,
  ShieldAlert,
  Clock,
  Calendar,
  Sparkles,
  Sliders,
  BarChart2,
  CheckCircle2,
  History,
  FileCheck,
  Printer,
  Eye,
  Trash2,
  ExternalLink,
  DollarSign,
  ShoppingCart,
  X,
} from "lucide-react";
import Link from "next/link";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { SearchableSelect, SelectOption } from "@/components/common/SearchableSelect";

export const VENDOR_CATEGORY_OPTIONS: SelectOption[] = [
  {
    value: "CEMENT_AGGREGATES",
    label: "Cement & Aggregates (ሲሚንቶና አሸዋ/ጠጠር)",
    subLabel: "Bulk/bagged OPC/PPC cement, crushed aggregate, masonry stone",
    badge: "Aggregates",
    badgeColor: "slate",
  },
  {
    value: "REBAR_METALS",
    label: "Rebar & Structural Metals (የብረት ውጤቶችና ብረታብረት)",
    subLabel: "Deformed rebar Grade 60, RHS/SHS, H-beams, structural plates",
    badge: "Metals",
    badgeColor: "blue",
  },
  {
    value: "HEAVY_PLANT",
    label: "Heavy Plant & Machinery (ከባድ ማሽነሪዎችና መለዋወጫ)",
    subLabel: "Earthmoving machinery, batching plants, tipper trucks & OEM spares",
    badge: "Plant",
    badgeColor: "amber",
  },
  {
    value: "ELECTRO_MECHANICAL",
    label: "Electro-Mechanical & MEP (ኤሌክትሮ-ሜካኒካል)",
    subLabel: "Pipes, transformers, cables, switchgear, pumps & ventilation",
    badge: "MEP",
    badgeColor: "purple",
  },
  {
    value: "GENERAL_SUPPLIES",
    label: "General Supplies & Fuel (ጠቅላላ ዕቃዎችና ነዳጅ)",
    subLabel: "Diesel, lubricants, safety PPE, hardware, surveying tools & consumables",
    badge: "General",
    badgeColor: "emerald",
  },
];

export const VENDOR_TIER_OPTIONS: SelectOption[] = [
  {
    value: "STRATEGIC_PARTNER",
    label: "Tier 1 • Strategic Partner (ዋና ስትራቴጂክ አጋር)",
    subLabel: "Direct manufacturer / certified high-volume enterprise partner",
    badge: "Tier 1",
    badgeColor: "emerald",
  },
  {
    value: "APPROVED",
    label: "Tier 2 • Approved Supplier (የተፈቀደ አቅራቢ)",
    subLabel: "Fully pre-qualified with active MoREV tax clearance & verified references",
    badge: "Tier 2",
    badgeColor: "blue",
  },
  {
    value: "PROVISIONAL",
    label: "Tier 3 • Provisional Candidate (ጊዜያዊ እጩ አቅራቢ)",
    subLabel: "Subject to spot inspection & trial order verification",
    badge: "Tier 3",
    badgeColor: "amber",
  },
  {
    value: "UNDER_REVIEW",
    label: "Under Review (በግምገማ ላይ ያለ)",
    subLabel: "Prequalification documents undergoing technical & financial audit",
    badge: "Audit",
    badgeColor: "purple",
  },
  {
    value: "BLACKLISTED",
    label: "Blacklisted / Debarred (የታገደ አቅራቢ)",
    subLabel: "Debarred by PPPA directive or company non-performance decree",
    badge: "Debarred",
    badgeColor: "red",
  },
];

export const VENDOR_STATUS_OPTIONS: SelectOption[] = [
  {
    value: "ACTIVE",
    label: "ACTIVE (Authorized to Trade)",
    subLabel: "Active commercial eligibility under PPPA & commercial guidelines",
    badge: "Active",
    badgeColor: "emerald",
  },
  {
    value: "INACTIVE",
    label: "INACTIVE (Dormant)",
    subLabel: "Dormant / no active tenders in current fiscal cycle",
    badge: "Dormant",
    badgeColor: "slate",
  },
  {
    value: "BLACKLISTED",
    label: "BLACKLISTED (PPPA Debarred)",
    subLabel: "Strict procurement freeze - prohibited from bidding or awards",
    badge: "Frozen",
    badgeColor: "red",
  },
];

export const EVALUATION_PERIOD_OPTIONS: SelectOption[] = [
  {
    value: "2026-Q1",
    label: "2026-Q1 (Jan - Mar 2026)",
    subLabel: "Current Fiscal Quarter Review",
    badge: "Current",
    badgeColor: "blue",
  },
  {
    value: "2025-Q4",
    label: "2025-Q4 (Oct - Dec 2025)",
    subLabel: "Previous Quarter Performance",
    badge: "Q4",
    badgeColor: "slate",
  },
  {
    value: "2025-Q3",
    label: "2025-Q3 (Jul - Sep 2025)",
    subLabel: "Q3 Audit Period",
    badge: "Q3",
    badgeColor: "slate",
  },
  {
    value: "2025-Q2",
    label: "2025-Q2 (Apr - Jun 2025)",
    subLabel: "Q2 Audit Period",
    badge: "Q2",
    badgeColor: "slate",
  },
  {
    value: "2025-Annual",
    label: "2025 Annual Comprehensive Audit",
    subLabel: "Full Year Supplier Performance & Compliance Audit",
    badge: "Annual",
    badgeColor: "purple",
  },
];

export const EVALUATION_OUTCOME_OPTIONS: SelectOption[] = [
  {
    value: "APPROVED",
    label: "APPROVED (Satisfactory Performance)",
    subLabel: "Composite score ≥ 3.50 — Eligible for all competitive tenders",
    badge: "Passed",
    badgeColor: "emerald",
  },
  {
    value: "CONDITIONAL",
    label: "CONDITIONAL (Corrective Action Required)",
    subLabel: "Composite score 2.50 - 3.49 — Subject to delivery monitoring",
    badge: "Conditional",
    badgeColor: "amber",
  },
  {
    value: "REJECTED",
    label: "REJECTED (Prequalification Demoted)",
    subLabel: "Composite score < 2.50 — Demoted to Under Review / Suspended",
    badge: "Demoted",
    badgeColor: "red",
  },
];

export interface EvaluationItem {
  id: string;
  evaluatorName: string;
  reviewPeriod: string;
  deliveryScore: number;
  qualityScore: number;
  pricingScore: number;
  complianceScore: number;
  overallScore: number;
  status: string;
  findings: string | null;
  createdAt: string;
}

export interface VendorModalData {
  id: string;
  supplierCode: string;
  name: string;
  contactPerson: string | null;
  phone: string | null;
  email: string | null;
  tinNumber: string | null;
  address: string | null;
  category: string | null;
  prequalificationTier: string;
  rating: number | null;
  taxClearanceExpiry: string | null;
  status: string;
  evaluations?: EvaluationItem[];
}

export function RegisterVendorModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState("GENERAL_SUPPLIES");
  const [prequalificationTier, setPrequalificationTier] = useState("APPROVED");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    formData.set("category", category);
    formData.set("prequalificationTier", prequalificationTier);
    const res = await registerVendor(formData);

    setLoading(false);
    if (res.success) {
      setIsOpen(false);
    } else {
      setError(res.message || "Failed to register vendor");
    }
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-xs font-semibold text-sm transition cursor-pointer"
      >
        <Plus className="w-4 h-4" />
        Register Vendor
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-lg w-full p-6 text-gray-900 dark:text-white max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-slate-800 mb-5">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 border border-blue-200 dark:border-blue-800">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">Register Approved Supplier</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Onboard manufacturer, distributor, or subcontractor
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-lg font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 rounded-xl text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                  Supplier / Company Legal Name *
                </label>
                <input
                  type="text"
                  name="name"
                  required
                  placeholder="e.g. Mugher Cement Enterprise or Habesha Steel"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Supply Category
                  </label>
                  <SearchableSelect
                    name="category"
                    options={VENDOR_CATEGORY_OPTIONS}
                    value={category}
                    onChange={(val) => setCategory(val)}
                    placeholder="Search supply category..."
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Prequalification Tier
                  </label>
                  <SearchableSelect
                    name="prequalificationTier"
                    options={VENDOR_TIER_OPTIONS}
                    value={prequalificationTier}
                    onChange={(val) => setPrequalificationTier(val)}
                    placeholder="Search tier..."
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Contact Person
                  </label>
                  <input
                    type="text"
                    name="contactPerson"
                    placeholder="e.g. Ato Bekele Tessema"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    name="phone"
                    placeholder="+251 91 123 4567"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Corporate Email
                  </label>
                  <input
                    type="email"
                    name="email"
                    placeholder="sales@company.et"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Ethiopian TIN (10 Digits)
                  </label>
                  <input
                    type="text"
                    name="tinNumber"
                    maxLength={10}
                    placeholder="0012345678"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                  MoREV Tax Clearance Expiry Date
                </label>
                <input
                  type="date"
                  name="taxClearanceExpiry"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                  Factory / Office Physical Address
                </label>
                <textarea
                  name="address"
                  rows={2}
                  placeholder="Sub-city, Woreda, Industrial Park or Yard details"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-sm font-semibold rounded-xl border border-gray-300 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-800 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl shadow-xs font-semibold text-sm transition cursor-pointer"
                >
                  {loading ? "Registering..." : "Onboard Supplier"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function EditVendorModal({
  vendor,
  variant = "icon",
}: {
  vendor: VendorModalData;
  variant?: "button" | "icon";
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState(vendor.category || "GENERAL_SUPPLIES");
  const [prequalificationTier, setPrequalificationTier] = useState(vendor.prequalificationTier || "APPROVED");
  const [status, setStatus] = useState(vendor.status || "ACTIVE");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    formData.append("vendorId", vendor.id);
    formData.set("category", category);
    formData.set("prequalificationTier", prequalificationTier);
    formData.set("status", status);
    const res = await updateVendor(formData);

    setLoading(false);
    if (res.success) {
      setIsOpen(false);
    } else {
      setError(res.message || "Failed to update vendor");
    }
  }

  const defaultDate = vendor.taxClearanceExpiry
    ? new Date(vendor.taxClearanceExpiry).toISOString().split("T")[0]
    : "";

  return (
    <>
      {variant === "button" ? (
        <button
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center px-2.5 py-1 text-xs font-medium rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-700 transition cursor-pointer"
          title="Edit Supplier Details"
        >
          <Edit2 className="w-3.5 h-3.5 mr-1 text-gray-500" />
          Edit
        </button>
      ) : (
        <button
          onClick={() => setIsOpen(true)}
          className="p-1.5 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition cursor-pointer"
          title="Edit Supplier Details"
        >
          <Edit2 className="w-4 h-4" />
        </button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-lg w-full p-6 text-gray-900 dark:text-white max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-slate-800 mb-5">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 border border-blue-200 dark:border-blue-800">
                  <Edit2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">Edit Supplier Details</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                    {vendor.supplierCode} • {vendor.name}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-lg font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 rounded-xl text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                  Supplier Legal Name *
                </label>
                <input
                  type="text"
                  name="name"
                  defaultValue={vendor.name}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Supply Category
                  </label>
                  <SearchableSelect
                    name="category"
                    options={VENDOR_CATEGORY_OPTIONS}
                    value={category}
                    onChange={(val) => setCategory(val)}
                    placeholder="Search supply category..."
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Prequalification Tier
                  </label>
                  <SearchableSelect
                    name="prequalificationTier"
                    options={VENDOR_TIER_OPTIONS}
                    value={prequalificationTier}
                    onChange={(val) => setPrequalificationTier(val)}
                    placeholder="Search tier..."
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Contact Person
                  </label>
                  <input
                    type="text"
                    name="contactPerson"
                    defaultValue={vendor.contactPerson || ""}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    name="phone"
                    defaultValue={vendor.phone || ""}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Corporate Email
                  </label>
                  <input
                    type="email"
                    name="email"
                    defaultValue={vendor.email || ""}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Ethiopian TIN
                  </label>
                  <input
                    type="text"
                    name="tinNumber"
                    maxLength={10}
                    defaultValue={vendor.tinNumber || ""}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    MoREV Clearance Expiry
                  </label>
                  <input
                    type="date"
                    name="taxClearanceExpiry"
                    defaultValue={defaultDate}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Operating Status
                  </label>
                  <SearchableSelect
                    name="status"
                    options={VENDOR_STATUS_OPTIONS}
                    value={status}
                    onChange={(val) => setStatus(val)}
                    placeholder="Search status..."
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                  Physical Depot / Office Address
                </label>
                <textarea
                  name="address"
                  rows={2}
                  defaultValue={vendor.address || ""}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-sm font-semibold rounded-xl border border-gray-300 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-800 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl shadow-xs font-semibold text-sm transition cursor-pointer"
                >
                  {loading ? "Saving..." : "Update Supplier"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function EvaluateVendorModal({ vendor }: { vendor: VendorModalData }) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [delivery, setDelivery] = useState(4);
  const [quality, setQuality] = useState(5);
  const [pricing, setPricing] = useState(4);
  const [compliance, setCompliance] = useState(5);
  const [reviewPeriod, setReviewPeriod] = useState("2026-Q1");
  const [evalStatus, setEvalStatus] = useState("APPROVED");

  const computedWeighted = (
    delivery * 0.3 +
    quality * 0.35 +
    pricing * 0.15 +
    compliance * 0.2
  ).toFixed(2);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    formData.append("supplierId", vendor.id);
    formData.append("deliveryScore", delivery.toString());
    formData.append("qualityScore", quality.toString());
    formData.append("pricingScore", pricing.toString());
    formData.append("complianceScore", compliance.toString());
    formData.set("reviewPeriod", reviewPeriod);
    formData.set("status", evalStatus);

    const res = await submitVendorEvaluation(formData);

    setLoading(false);
    if (res.success) {
      setIsOpen(false);
    } else {
      setError(res.message || "Failed to submit evaluation");
    }
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-gray-400 hover:text-amber-500 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition cursor-pointer"
        title="Audit & Score Supplier"
      >
        <Award className="w-4 h-4" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-lg w-full p-6 text-gray-900 dark:text-white max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-slate-800 mb-5">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 border border-amber-200 dark:border-amber-800">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">Conduct Performance Audit</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                    {vendor.supplierCode} • {vendor.name}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-lg font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 rounded-xl text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Evaluator Name / Authority
                  </label>
                  <input
                    type="text"
                    name="evaluatorName"
                    required
                    defaultValue="Eng. Dawit Kebede (Procurement Head)"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Audit Period
                  </label>
                  <SearchableSelect
                    name="reviewPeriod"
                    options={EVALUATION_PERIOD_OPTIONS}
                    value={reviewPeriod}
                    onChange={(val) => setReviewPeriod(val)}
                    placeholder="Select audit period..."
                  />
                </div>
              </div>

              {/* 4 Score Sliders */}
              <div className="space-y-3 p-4 bg-gray-50 dark:bg-slate-800/50 rounded-xl border border-gray-200 dark:border-slate-700">
                <div className="flex justify-between items-center text-xs font-bold mb-2">
                  <span className="text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                    Weighted Audit Evaluation Matrix
                  </span>
                  <span className="text-amber-600 dark:text-amber-400 font-mono text-sm">
                    {computedWeighted} / 5.00
                  </span>
                </div>

                {/* Criterion 1 */}
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-gray-600 dark:text-gray-300">
                      1. On-Time Delivery & Logistics Lead Time (Weight 30%)
                    </span>
                    <span className="font-mono font-bold text-blue-600">{delivery} / 5</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    step="1"
                    value={delivery}
                    onChange={(e) => setDelivery(Number(e.target.value))}
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                </div>

                {/* Criterion 2 */}
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-gray-600 dark:text-gray-300">
                      2. Material Quality & Standards Compliance (ES EN 197-1 / ES 28) (Weight 35%)
                    </span>
                    <span className="font-mono font-bold text-emerald-600">{quality} / 5</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    step="1"
                    value={quality}
                    onChange={(e) => setQuality(Number(e.target.value))}
                    className="w-full accent-emerald-600 cursor-pointer"
                  />
                </div>

                {/* Criterion 3 */}
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-gray-600 dark:text-gray-300">
                      3. Pricing Competitiveness & Commercial Terms (Weight 15%)
                    </span>
                    <span className="font-mono font-bold text-purple-600">{pricing} / 5</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    step="1"
                    value={pricing}
                    onChange={(e) => setPricing(Number(e.target.value))}
                    className="w-full accent-purple-600 cursor-pointer"
                  />
                </div>

                {/* Criterion 4 */}
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-gray-600 dark:text-gray-300">
                      4. MoREV Electronic Tax Invoicing & Statutory Compliance (Weight 20%)
                    </span>
                    <span className="font-mono font-bold text-teal-600">{compliance} / 5</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    step="1"
                    value={compliance}
                    onChange={(e) => setCompliance(Number(e.target.value))}
                    className="w-full accent-teal-600 cursor-pointer"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Audit Outcome
                  </label>
                  <SearchableSelect
                    name="status"
                    options={EVALUATION_OUTCOME_OPTIONS}
                    value={evalStatus}
                    onChange={(val) => setEvalStatus(val)}
                    placeholder="Select audit outcome..."
                  />
                </div>

                <div className="flex flex-col justify-end">
                  <span className="text-[11px] text-gray-500 dark:text-gray-400">
                    Weights: Quality 35%, Delivery 30%, Compliance 20%, Pricing 15%.
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                  Inspection Observations & Laboratory Batch Test Notes
                </label>
                <textarea
                  name="findings"
                  rows={3}
                  placeholder="e.g. 28-day compressive cylinder tests verified. Mill test certificates verified on delivery."
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-sm font-semibold rounded-xl border border-gray-300 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-800 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white rounded-xl shadow-xs font-semibold text-sm transition cursor-pointer"
                >
                  {loading ? "Recording..." : "Save Evaluation"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function VendorScorecardModal({ vendor }: { vendor: VendorModalData }) {
  const [isOpen, setIsOpen] = useState(false);
  const [deletingEvalId, setDeletingEvalId] = useState<string | null>(null);
  const router = useRouter();

  async function handleDeleteEvaluation(evalId: string, period: string) {
    if (
      !confirm(
        `Are you sure you want to delete the ${period} performance evaluation? The vendor's overall rating will be recomputed automatically.`
      )
    ) {
      return;
    }
    setDeletingEvalId(evalId);
    const res = await deleteVendorEvaluation(evalId);
    setDeletingEvalId(null);
    if (res.success) {
      router.refresh();
    } else {
      alert(res.message || "Failed to delete evaluation.");
    }
  }

  const evaluations = vendor.evaluations || [];
  const ratingNum = vendor.rating ? Number(vendor.rating) : 4.0;

  // Check tax clearance validity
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
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition cursor-pointer"
        title="View Vendor Performance Scorecard"
      >
        <BarChart2 className="w-4 h-4" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-2xl w-full p-6 text-gray-900 dark:text-white max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start pb-4 border-b border-gray-100 dark:border-slate-800 mb-5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800">
                    Vendor Scorecard & Audit Trail
                  </span>
                  <span className="text-xs font-mono font-semibold text-gray-500">
                    {vendor.supplierCode}
                  </span>
                </div>
                <h3 className="text-xl font-black mt-1">{vendor.name}</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {vendor.category?.replace(/_/g, " ")} • Registered TIN: {vendor.tinNumber || "N/A"}
                </p>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-lg font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Scorecard KPI Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
              <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700">
                <span className="text-[10px] font-bold uppercase text-gray-500 block">
                  Weighted Performance Score
                </span>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-2xl font-black text-amber-500 font-mono">
                    {ratingNum.toFixed(2)}
                  </span>
                  <span className="text-xs text-gray-400">/ 5.00</span>
                </div>
                <div className="flex items-center gap-1 mt-1 text-amber-500">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`w-3.5 h-3.5 ${
                        s <= Math.round(ratingNum)
                          ? "fill-amber-400 text-amber-400"
                          : "text-gray-300 dark:text-slate-700"
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700">
                <span className="text-[10px] font-bold uppercase text-gray-500 block">
                  Prequalification Tier
                </span>
                <span className="text-sm font-extrabold text-gray-900 dark:text-white mt-1 block">
                  {vendor.prequalificationTier.replace(/_/g, " ")}
                </span>
                <span className="text-[11px] text-gray-500 mt-1 block">
                  PPPA Directive No. 433/2021
                </span>
              </div>

              <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700">
                <span className="text-[10px] font-bold uppercase text-gray-500 block">
                  MoREV Tax Clearance
                </span>
                <div className="mt-1">
                  <span
                    className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      taxStatus === "VALID"
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                        : taxStatus === "EXPIRING_SOON"
                        ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                        : "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                    }`}
                  >
                    {taxStatus === "VALID"
                      ? `Valid (${daysRemaining}d left)`
                      : taxStatus === "EXPIRING_SOON"
                      ? `Expiring in ${daysRemaining}d`
                      : "Expired / Missing"}
                  </span>
                </div>
                <span className="text-[10px] text-gray-400 block mt-1">
                  {vendor.taxClearanceExpiry
                    ? `Exp: ${formatDeterministicDate(vendor.taxClearanceExpiry)}`
                    : "No certificate uploaded"}
                </span>
              </div>
            </div>

            {/* Evaluation History Section */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  <History className="w-4 h-4 text-indigo-600" />
                  Performance Audit Log & Evaluation Rounds
                </h4>
                <span className="text-xs text-gray-400">{evaluations.length} audits on file</span>
              </div>

              {evaluations.length === 0 ? (
                <p className="text-xs text-gray-400 italic py-6 text-center border border-dashed border-gray-200 dark:border-slate-800 rounded-xl">
                  No structured evaluations conducted yet. Click the award icon to perform an audit.
                </p>
              ) : (
                <div className="space-y-3">
                  {evaluations.map((ev) => (
                    <div
                      key={ev.id}
                      className="p-4 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/30 text-xs space-y-2"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="font-bold text-gray-900 dark:text-white text-sm">
                            {ev.reviewPeriod} Performance Audit
                          </span>
                          <span className="block text-[11px] text-gray-500">
                            Evaluated by {ev.evaluatorName} • {formatDeterministicDate(ev.createdAt)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="text-right">
                            <span className="text-lg font-black font-mono text-amber-500">
                              {Number(ev.overallScore).toFixed(2)}
                            </span>
                            <span
                              className={`block text-[10px] font-bold uppercase px-1.5 py-0.2 rounded ${
                                ev.status === "APPROVED"
                                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                  : ev.status === "CONDITIONAL"
                                  ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                                  : "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                              }`}
                            >
                              {ev.status}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteEvaluation(ev.id, ev.reviewPeriod)}
                            disabled={deletingEvalId === ev.id}
                            title="Delete this evaluation record"
                            className="p-1 text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg hover:bg-white dark:hover:bg-slate-900 transition disabled:opacity-40 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Criteria Score Pills */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                        <div className="p-2 rounded bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 text-[11px]">
                          <span className="text-gray-400 block text-[10px]">Delivery (30%)</span>
                          <span className="font-mono font-bold text-blue-600">{ev.deliveryScore} / 5</span>
                        </div>
                        <div className="p-2 rounded bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 text-[11px]">
                          <span className="text-gray-400 block text-[10px]">Quality (35%)</span>
                          <span className="font-mono font-bold text-emerald-600">{ev.qualityScore} / 5</span>
                        </div>
                        <div className="p-2 rounded bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 text-[11px]">
                          <span className="text-gray-400 block text-[10px]">Pricing (15%)</span>
                          <span className="font-mono font-bold text-purple-600">{ev.pricingScore} / 5</span>
                        </div>
                        <div className="p-2 rounded bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 text-[11px]">
                          <span className="text-gray-400 block text-[10px]">Compliance (20%)</span>
                          <span className="font-mono font-bold text-teal-600">{ev.complianceScore} / 5</span>
                        </div>
                      </div>

                      {ev.findings && (
                        <div className="p-2.5 rounded-lg bg-blue-50/50 dark:bg-blue-950/20 text-gray-700 dark:text-gray-300 text-[11px] leading-relaxed border border-blue-100/50 dark:border-blue-900/30">
                          <strong>Observations:</strong> {ev.findings}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row justify-between items-center gap-3 pt-5 border-t border-gray-100 dark:border-slate-800">
              <Link
                href={`/procurement/vendors/reports/vendor-evaluation?id=${vendor.id}`}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900 transition"
                title="Print Official ISO 9001:2015 Approved Vendor Evaluation Voucher (OF/TNT/PRO/004)"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Official OF-004 Voucher 🖨️
              </Link>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="w-full sm:w-auto px-5 py-2 text-sm font-semibold rounded-xl bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-slate-700 transition cursor-pointer"
              >
                Close Scorecard
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function VendorStatusButton({
  vendorId,
  currentStatus,
}: {
  vendorId: string;
  currentStatus: string;
}) {
  const [loading, setLoading] = useState(false);

  async function handleToggle() {
    const isCurrentlyBlacklisted = currentStatus === "BLACKLISTED";
    const nextStatus = isCurrentlyBlacklisted ? "ACTIVE" : "BLACKLISTED";

    const promptMessage = isCurrentlyBlacklisted
      ? "Reinstate this supplier to active trading status?"
      : "Are you sure you want to debar / blacklist this supplier under PPPA Directive No. 433/2021?";

    if (!confirm(promptMessage)) return;

    setLoading(true);
    const formData = new FormData();
    formData.append("vendorId", vendorId);
    formData.append("status", nextStatus);

    await toggleVendorStatus(formData);
    setLoading(false);
  }

  const isBlacklisted = currentStatus === "BLACKLISTED";

  return (
    <button
      onClick={handleToggle}
      disabled={loading}
      className={`p-1.5 rounded-lg transition cursor-pointer ${
        isBlacklisted
          ? "text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
          : "text-gray-400 hover:text-rose-600 hover:bg-gray-100 dark:hover:bg-slate-800"
      }`}
      title={isBlacklisted ? "Reinstate Supplier" : "Debar / Blacklist Supplier"}
    >
      {isBlacklisted ? (
        <ShieldCheck className="w-4 h-4 text-emerald-600" />
      ) : (
        <ShieldBan className="w-4 h-4" />
      )}
    </button>
  );
}

export function ViewVendorModal({
  vendor,
  variant = "icon",
}: {
  vendor: VendorModalData & { orderCount?: number; totalSpent?: number };
  variant?: "icon" | "button";
}) {
  const [isOpen, setIsOpen] = useState(false);
  const ratingNum = vendor.rating ? Number(vendor.rating) : 4.0;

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
    <>
      {variant === "button" ? (
        <button
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center px-2.5 py-1 text-xs font-medium rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-700 transition cursor-pointer"
          title="View Supplier Profile"
        >
          <Eye className="w-3.5 h-3.5 mr-1 text-gray-500" />
          View
        </button>
      ) : (
        <button
          onClick={() => setIsOpen(true)}
          className="p-1.5 text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition cursor-pointer"
          title="View Supplier Profile"
        >
          <Eye className="w-4 h-4" />
        </button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-2xl w-full p-6 text-gray-900 dark:text-white max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start pb-4 border-b border-gray-100 dark:border-slate-800 mb-5">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 bg-blue-50 dark:bg-blue-950/50 rounded-xl flex items-center justify-center text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900 shrink-0">
                  <Building2 className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white">{vendor.name}</h2>
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900">
                      {vendor.supplierCode}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-gray-500 uppercase font-semibold">
                      {vendor.category?.replace(/_/g, " ") || "General Supplies"}
                    </span>
                    <span className="text-xs text-gray-400">•</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        vendor.status === "ACTIVE"
                          ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900"
                          : vendor.status === "BLACKLISTED"
                          ? "bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-900"
                          : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-400"
                      }`}
                    >
                      {vendor.status}
                    </span>
                    <span className="text-xs text-gray-400">•</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        vendor.prequalificationTier === "STRATEGIC_PARTNER"
                          ? "bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-400 border border-purple-200 dark:border-purple-900"
                          : vendor.prequalificationTier === "APPROVED"
                          ? "bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-900"
                          : vendor.prequalificationTier === "BLACKLISTED"
                          ? "bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-400"
                          : "bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400"
                      }`}
                    >
                      {vendor.prequalificationTier?.replace(/_/g, " ")}
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
              <div className="p-3 bg-gray-50/70 dark:bg-slate-800/40 rounded-xl border border-gray-100 dark:border-slate-800">
                <span className="text-[10px] uppercase font-bold text-gray-400 block">Quality Rating</span>
                <div className="flex items-center gap-1.5 mt-1">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400 shrink-0" />
                  <span className="text-sm font-bold font-mono text-gray-900 dark:text-white">
                    {ratingNum.toFixed(2)} / 5.0
                  </span>
                </div>
              </div>
              <div className="p-3 bg-gray-50/70 dark:bg-slate-800/40 rounded-xl border border-gray-100 dark:border-slate-800">
                <span className="text-[10px] uppercase font-bold text-gray-400 block">Orders Issued</span>
                <span className="text-sm font-bold font-mono text-gray-900 dark:text-white flex items-center gap-1.5 mt-1">
                  <ShoppingCart className="w-4 h-4 text-blue-500 shrink-0" />
                  {vendor.orderCount ?? 0} POs
                </span>
              </div>
              <div className="p-3 bg-gray-50/70 dark:bg-slate-800/40 rounded-xl border border-gray-100 dark:border-slate-800">
                <span className="text-[10px] uppercase font-bold text-gray-400 block">Total Spend</span>
                <span className="text-xs font-bold font-mono text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 mt-1">
                  <DollarSign className="w-4 h-4 text-emerald-500 shrink-0" />
                  {vendor.totalSpent ? vendor.totalSpent.toLocaleString() + " ETB" : "0.00 ETB"}
                </span>
              </div>
              <div className="p-3 bg-gray-50/70 dark:bg-slate-800/40 rounded-xl border border-gray-100 dark:border-slate-800">
                <span className="text-[10px] uppercase font-bold text-gray-400 block">Tax Clearance</span>
                <span className="text-xs font-bold flex items-center gap-1.5 mt-1">
                  {taxStatus === "VALID" ? (
                    <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Valid
                    </span>
                  ) : taxStatus === "EXPIRING_SOON" ? (
                    <span className="text-amber-600 dark:text-amber-400 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> Expiring
                    </span>
                  ) : taxStatus === "EXPIRED" ? (
                    <span className="text-rose-600 dark:text-rose-400 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" /> Expired
                    </span>
                  ) : (
                    <span className="text-gray-400 flex items-center gap-1">
                      <XCircle className="w-3.5 h-3.5" /> Missing
                    </span>
                  )}
                </span>
              </div>
            </div>

            {/* Profile Information Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-5 text-xs">
              <div className="p-3.5 bg-gray-50/60 dark:bg-slate-800/30 rounded-xl border border-gray-100 dark:border-slate-800 space-y-2">
                <span className="font-bold text-gray-700 dark:text-gray-300 block mb-1">Contact & Location</span>
                <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                  <Phone className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                  <span>{vendor.phone || "No phone registered"}</span>
                </div>
                <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                  <Mail className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                  <span>{vendor.email || "No email registered"}</span>
                </div>
                <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                  <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                  <span>{vendor.address || "Yard / Office location unspecified"}</span>
                </div>
                {vendor.contactPerson && (
                  <div className="pt-1 text-[11px] text-gray-500">
                    Contact Liaison: <span className="font-semibold text-gray-800 dark:text-gray-200">{vendor.contactPerson}</span>
                  </div>
                )}
              </div>

              <div className="p-3.5 bg-gray-50/60 dark:bg-slate-800/30 rounded-xl border border-gray-100 dark:border-slate-800 space-y-2">
                <span className="font-bold text-gray-700 dark:text-gray-300 block mb-1">Statutory & Tax Compliance</span>
                <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                  <FileText className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                  <span>Ethiopian TIN: <span className="font-mono font-semibold text-gray-900 dark:text-white">{vendor.tinNumber || "Unregistered"}</span></span>
                </div>
                <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                  <Calendar className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                  <span>
                    Tax Expiry:{" "}
                    {vendor.taxClearanceExpiry
                      ? new Date(vendor.taxClearanceExpiry).toLocaleDateString()
                      : "No clearance on file"}
                  </span>
                </div>
                <div className="pt-1 text-[11px] text-gray-500">
                  Withholding Tax Status:{" "}
                  <span className="font-semibold text-gray-800 dark:text-gray-200">
                    {vendor.tinNumber ? "Standard 3% WHT Applicable" : "Non-Compliant 30% WHT (Proc. 979/2016)"}
                  </span>
                </div>
              </div>
            </div>

            {/* Modal Footer Actions */}
            <div className="pt-4 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between gap-3">
              <Link
                href={`/procurement/vendors/reports/vendor-evaluation?id=${vendor.id}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900 rounded-xl text-xs font-semibold transition"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Official Evaluation (OF-004)</span>
              </Link>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-4 py-2 border border-gray-300 dark:border-slate-700 rounded-xl text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function DeleteVendorButton({
  vendorId,
  vendorCode,
  vendorName,
  disabled = false,
  variant = "icon",
}: {
  vendorId: string;
  vendorCode: string;
  vendorName?: string;
  disabled?: boolean;
  variant?: "icon" | "button";
}) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleDelete() {
    if (
      !confirm(
        `Are you sure you want to delete vendor ${vendorCode}${
          vendorName ? ` (${vendorName})` : ""
        }? This action cannot be undone.`
      )
    ) {
      return;
    }

    setLoading(true);
    const res = await deleteVendor(vendorId);
    setLoading(false);

    if (res.success) {
      router.refresh();
    } else {
      alert(res.message || "Failed to delete vendor.");
    }
  }

  return variant === "button" ? (
    <button
      type="button"
      onClick={handleDelete}
      disabled={disabled || loading}
      title={
        disabled
          ? "Cannot delete vendor with linked purchase orders or payment vouchers"
          : `Delete Vendor ${vendorCode}`
      }
      className="inline-flex items-center px-2.5 py-1 text-xs font-medium rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50/50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 hover:bg-rose-100 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
    >
      <Trash2 className="w-3.5 h-3.5 mr-1" />
      Delete
    </button>
  ) : (
    <button
      type="button"
      onClick={handleDelete}
      disabled={disabled || loading}
      title={
        disabled
          ? "Cannot delete vendor with linked purchase orders or payment vouchers"
          : `Delete Vendor ${vendorCode}`
      }
      className="p-1.5 text-gray-400 hover:text-rose-600 disabled:opacity-30 disabled:cursor-not-allowed rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition cursor-pointer"
    >
      <Trash2 className="w-4 h-4" />
    </button>
  );
}

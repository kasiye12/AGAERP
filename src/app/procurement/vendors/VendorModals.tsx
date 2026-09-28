"use client";

import React, { useState } from "react";
import {
  registerVendor,
  updateVendor,
  toggleVendorStatus,
  submitVendorEvaluation,
  updatePrequalificationTier,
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
} from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";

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

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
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

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Supply Category
                  </label>
                  <select
                    name="category"
                    defaultValue="GENERAL_SUPPLIES"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  >
                    <option value="CEMENT_AGGREGATES">Cement & Aggregates</option>
                    <option value="REBAR_METALS">Rebar & Structural Metals</option>
                    <option value="HEAVY_PLANT">Heavy Plant & Machinery</option>
                    <option value="ELECTRO_MECHANICAL">Electro-Mechanical & MEP</option>
                    <option value="GENERAL_SUPPLIES">General Supplies & Fuel</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Prequalification Tier
                  </label>
                  <select
                    name="prequalificationTier"
                    defaultValue="APPROVED"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  >
                    <option value="STRATEGIC_PARTNER">Tier 1 • Strategic Partner</option>
                    <option value="APPROVED">Tier 2 • Approved Supplier</option>
                    <option value="PROVISIONAL">Tier 3 • Provisional Candidate</option>
                    <option value="UNDER_REVIEW">Under Review</option>
                  </select>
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

export function EditVendorModal({ vendor }: { vendor: VendorModalData }) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    formData.append("vendorId", vendor.id);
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
      <button
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition cursor-pointer"
        title="Edit Supplier Details"
      >
        <Edit2 className="w-4 h-4" />
      </button>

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

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Supply Category
                  </label>
                  <select
                    name="category"
                    defaultValue={vendor.category || "GENERAL_SUPPLIES"}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  >
                    <option value="CEMENT_AGGREGATES">Cement & Aggregates</option>
                    <option value="REBAR_METALS">Rebar & Structural Metals</option>
                    <option value="HEAVY_PLANT">Heavy Plant & Machinery</option>
                    <option value="ELECTRO_MECHANICAL">Electro-Mechanical & MEP</option>
                    <option value="GENERAL_SUPPLIES">General Supplies & Fuel</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Prequalification Tier
                  </label>
                  <select
                    name="prequalificationTier"
                    defaultValue={vendor.prequalificationTier || "APPROVED"}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  >
                    <option value="STRATEGIC_PARTNER">Tier 1 • Strategic Partner</option>
                    <option value="APPROVED">Tier 2 • Approved Supplier</option>
                    <option value="PROVISIONAL">Tier 3 • Provisional Candidate</option>
                    <option value="UNDER_REVIEW">Under Review</option>
                    <option value="BLACKLISTED">Blacklisted / Debarred</option>
                  </select>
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

              <div className="grid grid-cols-2 gap-3">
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
                  <select
                    name="status"
                    defaultValue={vendor.status}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  >
                    <option value="ACTIVE">ACTIVE (Authorized to Trade)</option>
                    <option value="INACTIVE">INACTIVE (Dormant)</option>
                    <option value="BLACKLISTED">BLACKLISTED (PPPA Debarred)</option>
                  </select>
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
              <div className="grid grid-cols-2 gap-3">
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
                  <select
                    name="reviewPeriod"
                    defaultValue="2024-Q3"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  >
                    <option value="2024-Q4">2024-Q4 (Oct - Dec)</option>
                    <option value="2024-Q3">2024-Q3 (Jul - Sep)</option>
                    <option value="2024-Q2">2024-Q2 (Apr - Jun)</option>
                    <option value="2024-H1">2024-H1 (Jan - Jun)</option>
                  </select>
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

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Audit Outcome
                  </label>
                  <select
                    name="status"
                    defaultValue="APPROVED"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  >
                    <option value="APPROVED">APPROVED (Satisfactory)</option>
                    <option value="CONDITIONAL">CONDITIONAL (Corrective Action Required)</option>
                    <option value="REJECTED">REJECTED (Prequalification Demoted)</option>
                  </select>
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

            <div className="flex justify-end pt-5 border-t border-gray-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-5 py-2 text-sm font-semibold rounded-xl bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-slate-700 transition cursor-pointer"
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

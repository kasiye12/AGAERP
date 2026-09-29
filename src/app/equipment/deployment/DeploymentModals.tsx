"use client";

import { useState } from "react";
import {
  dispatchEquipmentToSite,
  transferEquipmentSiteToSite,
  demobilizeEquipment,
  recordCommercialRental,
  logEquipmentTimeSheet,
} from "./actions";
import {
  Truck,
  RefreshCw,
  CalendarCheck,
  RotateCcw,
  AlertCircle,
  Clock,
  MapPin,
  DollarSign,
  Gauge,
  Building,
} from "lucide-react";

export function DispatchModal({
  availableEquipment,
  projects,
}: {
  availableEquipment: Array<{
    id: string;
    name: string;
    plateNumber: string | null;
    category: string;
  }>;
  projects: Array<{
    id: string;
    name: string;
    code: string;
    location: string | null;
  }>;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const res = await dispatchEquipmentToSite(formData);

    setLoading(false);
    if (res.success) {
      setIsOpen(false);
    } else {
      setError(res.message || "Failed to dispatch equipment");
    }
  }

  const today = new Date().toISOString().split("T")[0];

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center justify-center p-3.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-sm font-semibold text-sm transition gap-2"
      >
        <Truck className="w-5 h-5" />
        <span>Dispatch to Site</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-lg w-full p-6 text-gray-900 dark:text-white">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-slate-800 mb-5">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 border border-blue-200 dark:border-blue-800">
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">Dispatch Heavy Equipment</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Mobilize machinery from central depot to project jobsite
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-lg font-bold"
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
                  Select Available Equipment Asset *
                </label>
                <select
                  name="equipmentId"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                  {availableEquipment.length === 0 ? (
                    <option value="">No machinery currently available in depot</option>
                  ) : (
                    availableEquipment.map((eq) => (
                      <option key={eq.id} value={eq.id}>
                        {eq.name} ({eq.plateNumber || "No Plate"}) — {eq.category}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                  Destination Project Site *
                </label>
                <select
                  name="projectId"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      [{p.code}] {p.name} {p.location ? `• ${p.location}` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Deployment Date *
                  </label>
                  <input
                    type="date"
                    name="deployDate"
                    required
                    defaultValue={today}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Initial SMU / Hour Meter
                  </label>
                  <input
                    type="number"
                    name="meterReading"
                    step="0.1"
                    min="0"
                    placeholder="e.g. 1240.5 hrs"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                  Commercial Rental Rate (ETB/hour)
                </label>
                <input
                  type="number"
                  name="rentalRate"
                  step="0.01"
                  min="0"
                  placeholder="Leave empty for internal TNT company project"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
                />
                <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-1">
                  Optional: If deployed to third-party subcontractor, enter agreed hourly equipment rate.
                </p>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-gray-100 dark:border-slate-800 mt-6">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-sm font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || availableEquipment.length === 0}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold shadow flex items-center gap-2 disabled:opacity-50"
                >
                  {loading ? "Mobilizing..." : "Dispatch Machine"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function TransferModal({
  activeDeployments,
  projects,
}: {
  activeDeployments: Array<{
    id: string;
    meterReading: any;
    rentalRate: any;
    equipment: {
      id: string;
      name: string;
      plateNumber: string | null;
    };
    project: {
      id: string;
      name: string;
    };
  }>;
  projects: Array<{
    id: string;
    name: string;
    code: string;
  }>;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const res = await transferEquipmentSiteToSite(formData);

    setLoading(false);
    if (res.success) {
      setIsOpen(false);
    } else {
      setError(res.message || "Failed to transfer equipment");
    }
  }

  const today = new Date().toISOString().split("T")[0];

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center justify-center p-3.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl shadow-sm font-semibold text-sm transition gap-2"
      >
        <RefreshCw className="w-5 h-5" />
        <span>Transfer Equipment</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-lg w-full p-6 text-gray-900 dark:text-white">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-slate-800 mb-5">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-orange-50 dark:bg-orange-950/40 text-orange-600 border border-orange-200 dark:border-orange-800">
                  <RefreshCw className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">Site-to-Site Machinery Transfer</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Relocate active equipment directly between project locations
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-lg font-bold"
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
                  Select Active Deployed Machine *
                </label>
                <select
                  name="currentDeploymentId"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-orange-500 focus:outline-none"
                >
                  {activeDeployments.length === 0 ? (
                    <option value="">No active machinery deployments available</option>
                  ) : (
                    activeDeployments.map((dep) => (
                      <option key={dep.id} value={dep.id}>
                        {dep.equipment.name} ({dep.equipment.plateNumber || "No Plate"}) — Currently at: {dep.project.name}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                  Target Destination Project *
                </label>
                <select
                  name="targetProjectId"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-orange-500 focus:outline-none"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      [{p.code}] {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Transfer Date *
                  </label>
                  <input
                    type="date"
                    name="transferDate"
                    required
                    defaultValue={today}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-orange-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Handover Hour Meter (SMU)
                  </label>
                  <input
                    type="number"
                    name="meterReading"
                    step="0.1"
                    min="0"
                    placeholder="e.g. 1520.0"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-orange-500 focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-gray-100 dark:border-slate-800 mt-6">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-sm font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || activeDeployments.length === 0}
                  className="px-5 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-sm font-semibold shadow flex items-center gap-2 disabled:opacity-50"
                >
                  {loading ? "Relocating..." : "Execute Transfer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function LogRentalModal({
  availableEquipment,
  projects,
}: {
  availableEquipment: Array<{
    id: string;
    name: string;
    plateNumber: string | null;
    category: string;
  }>;
  projects: Array<{
    id: string;
    name: string;
    code: string;
  }>;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const res = await recordCommercialRental(formData);

    setLoading(false);
    if (res.success) {
      setIsOpen(false);
    } else {
      setError(res.message || "Failed to log commercial rental agreement");
    }
  }

  const today = new Date().toISOString().split("T")[0];

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center justify-center p-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-sm font-semibold text-sm transition gap-2"
      >
        <CalendarCheck className="w-5 h-5" />
        <span>Log Commercial Rental</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-150 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-2xl w-full p-6 text-gray-900 dark:text-white my-auto max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-slate-800 mb-5">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 border border-emerald-200 dark:border-emerald-800">
                  <CalendarCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">New Commercial Equipment Lease Agreement (ERA-01)</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Lease heavy machinery to external clients with full contract metadata, taxes & operator terms
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-lg font-bold"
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

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              {/* SECTION: CLIENT IDENTITY */}
              <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl space-y-3 border border-gray-200 dark:border-slate-700">
                <div className="font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider text-[11px]">
                  1. Customer / Lessee Particulars (የተከራይ መረጃ)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Customer / Organization Name *</label>
                    <input
                      type="text"
                      name="customerName"
                      required
                      placeholder="e.g. Oromia Roads Authority"
                      className="w-full p-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Customer TIN (የግብር ከፋይ ቁጥር) *</label>
                    <input
                      type="text"
                      name="customerTin"
                      required
                      placeholder="e.g. 0038918231"
                      className="w-full p-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Trade License No (የንግድ ፈቃድ) *</label>
                    <input
                      type="text"
                      name="licenseNumber"
                      required
                      placeholder="e.g. OR/MOT/2016/9941"
                      className="w-full p-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION: EQUIPMENT & LOCATION */}
              <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl space-y-3 border border-gray-200 dark:border-slate-700">
                <div className="font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider text-[11px]">
                  2. Machinery &amp; Work Location (ማሽነሪና የስራ ቦታ)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Machinery to Lease *</label>
                    <select
                      name="equipmentId"
                      required
                      className="w-full p-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      {availableEquipment.map((eq) => (
                        <option key={eq.id} value={eq.id}>
                          {eq.name} ({eq.plateNumber || "No Plate"}) • {eq.category}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Subcontract Project / Account *</label>
                    <select
                      name="projectId"
                      required
                      className="w-full p-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>
                          [{p.code}] {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Deployment Location / Site (የስራ ቦታ) *</label>
                    <input
                      type="text"
                      name="location"
                      required
                      placeholder="e.g. Modjo-Hawassa Highway Project Site"
                      className="w-full p-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Assigned TNT Operator / Driver (ኦፕሬተር)</label>
                    <input
                      type="text"
                      name="operatorName"
                      placeholder="e.g. Tsegaye Woldemariam (Grade 5)"
                      className="w-full p-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION: TARIFF & FINANCIAL SCHEDULE */}
              <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl space-y-3 border border-gray-200 dark:border-slate-700">
                <div className="font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider text-[11px]">
                  3. Rental Rates, Duration &amp; Statutory Taxes (የኪራይ ዋጋና ታክስ)
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Agreement Date *</label>
                    <input
                      type="date"
                      name="agreementDate"
                      required
                      defaultValue={today}
                      className="w-full p-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Duration (Days) *</label>
                    <input
                      type="number"
                      name="durationDays"
                      required
                      defaultValue={30}
                      min={1}
                      className="w-full p-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Hourly Tariff (ETB) *</label>
                    <input
                      type="number"
                      name="hourlyRate"
                      required
                      step="0.01"
                      min={100}
                      placeholder="3500.00"
                      className="w-full p-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Opening SMU (hrs)</label>
                    <input
                      type="number"
                      name="openingSmu"
                      step="0.1"
                      placeholder="e.g. 3210.0"
                      className="w-full p-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="flex items-center gap-2 p-2 bg-white dark:bg-slate-900 rounded-lg border border-gray-200 dark:border-slate-700">
                    <span className="font-bold text-emerald-600">+ 15% VAT:</span>
                    <span className="text-[11px] text-gray-500">Statutory Value Added Tax</span>
                    <input type="hidden" name="vatPercent" value="15.00" />
                  </div>
                  <div className="flex items-center gap-2 p-2 bg-white dark:bg-slate-900 rounded-lg border border-gray-200 dark:border-slate-700">
                    <span className="font-bold text-red-600">- 2% WHT:</span>
                    <span className="text-[11px] text-gray-500">Withholding Tax Remittance</span>
                    <input type="hidden" name="whtPercent" value="2.00" />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-gray-100 dark:border-slate-800 mt-6">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-sm font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || availableEquipment.length === 0}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold shadow flex items-center gap-2 disabled:opacity-50"
                >
                  {loading ? "Activating..." : "Execute Commercial Agreement (ERA-01)"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function LogTimeSheetModal({
  deployment,
}: {
  deployment: any;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    formData.append("deploymentId", deployment.id);
    const res = await logEquipmentTimeSheet(formData);

    setLoading(false);
    if (res.success) {
      setIsOpen(false);
    } else {
      setError(res.message || "Failed to log equipment timesheet");
    }
  }

  const openingSmu = Number(deployment.openingSmu || deployment.meterReading || 0);

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md bg-blue-50 hover:bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800 transition"
        title="Log Operating Hours, Fuel & Trips"
      >
        <Gauge className="w-3 h-3" />
        <span>Log Time / Fuel</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-lg w-full p-6 text-gray-900 dark:text-white">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-slate-800 mb-5">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 border border-blue-200 dark:border-blue-800">
                  <Gauge className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">Equipment Time Tracking &amp; Fuel Telemetry</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Record operating SMU hours, idle time, fuel consumption and trips for {deployment.equipment.name}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-lg font-bold"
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

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              {/* SMU Hours */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Opening SMU Hour Meter *</label>
                  <input
                    type="number"
                    step="0.1"
                    name="openingSmu"
                    required
                    defaultValue={openingSmu || undefined}
                    placeholder="e.g. 3210.0"
                    className="w-full p-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Closing SMU Hour Meter *</label>
                  <input
                    type="number"
                    step="0.1"
                    name="closingSmu"
                    required
                    defaultValue={deployment.closingSmu ? Number(deployment.closingSmu) : undefined}
                    placeholder="e.g. 3450.0"
                    className="w-full p-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Working Hours</label>
                  <input
                    type="number"
                    step="0.1"
                    name="totalWorkingHours"
                    defaultValue={deployment.totalWorkingHours ? Number(deployment.totalWorkingHours) : undefined}
                    placeholder="e.g. 240.0"
                    className="w-full p-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Idle Hours</label>
                  <input
                    type="number"
                    step="0.1"
                    name="idleHours"
                    defaultValue={deployment.idleHours ? Number(deployment.idleHours) : undefined}
                    placeholder="e.g. 12.0"
                    className="w-full p-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Breakdown Hours</label>
                  <input
                    type="number"
                    step="0.1"
                    name="breakdownHours"
                    defaultValue={deployment.breakdownHours ? Number(deployment.breakdownHours) : undefined}
                    placeholder="e.g. 4.0"
                    className="w-full p-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 font-mono text-red-600"
                  />
                </div>
              </div>

              {/* Fuel Utilization */}
              <div className="grid grid-cols-2 gap-3 p-3 bg-blue-50/50 dark:bg-blue-950/20 rounded-xl border border-blue-200 dark:border-blue-900">
                <div>
                  <label className="block font-semibold mb-1 text-blue-900 dark:text-blue-300">
                    Fuel Supplied (Gas Oil / Diesel Liters)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    name="fuelSuppliedLiters"
                    defaultValue={deployment.fuelSuppliedLiters ? Number(deployment.fuelSuppliedLiters) : undefined}
                    placeholder="e.g. 6840.0"
                    className="w-full p-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-blue-900 dark:text-blue-300">
                    Fuel Burn Rate (L/hr or KM/L)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    name="fuelBurnRate"
                    defaultValue={deployment.fuelBurnRate ? Number(deployment.fuelBurnRate) : undefined}
                    placeholder="e.g. 28.5"
                    className="w-full p-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
              </div>

              {/* Trip & KM (Haulage) */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Total Trips (ጉዞዎች)</label>
                  <input
                    type="number"
                    name="totalTrips"
                    defaultValue={deployment.totalTrips ?? undefined}
                    placeholder="e.g. 184"
                    className="w-full p-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Total Distance (ጠቅላላ ኪ.ሜ)</label>
                  <input
                    type="number"
                    step="0.1"
                    name="totalKm"
                    defaultValue={deployment.totalKm ? Number(deployment.totalKm) : undefined}
                    placeholder="e.g. 4260.0"
                    className="w-full p-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-gray-100 dark:border-slate-800 mt-6">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-sm font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold shadow flex items-center gap-2 disabled:opacity-50"
                >
                  {loading ? "Recording..." : "Save Time & Fuel Telemetry"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function DemobilizeButton({
  deploymentId,
  equipmentName,
}: {
  deploymentId: string;
  equipmentName: string;
}) {
  const [loading, setLoading] = useState(false);

  async function handleDemobilize() {
    const finalMeterStr = prompt(
      `Confirm demobilization of ${equipmentName} back to Central Depot?\nEnter closing SMU / Hour Meter reading:`,
      ""
    );
    if (finalMeterStr === null) return; // User clicked cancel

    setLoading(true);
    const fd = new FormData();
    fd.append("deploymentId", deploymentId);
    fd.append("returnDate", new Date().toISOString().split("T")[0]);
    if (finalMeterStr.trim()) {
      fd.append("finalMeterReading", finalMeterStr.trim());
    }
    await demobilizeEquipment(fd);
    setLoading(false);
  }

  return (
    <button
      onClick={handleDemobilize}
      disabled={loading}
      title="Demobilize back to Base Equipment Yard"
      className="px-2.5 py-1 bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 rounded text-[11px] font-bold transition flex items-center gap-1.5 disabled:opacity-50 border border-gray-200 dark:border-slate-700"
    >
      <RotateCcw className="w-3 h-3 text-indigo-500" />
      {loading ? "Demobilizing..." : "Demobilize"}
    </button>
  );
}

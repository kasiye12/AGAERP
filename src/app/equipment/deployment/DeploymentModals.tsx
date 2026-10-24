"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  dispatchEquipmentToSite,
  transferEquipmentSiteToSite,
  demobilizeEquipment,
  recordCommercialRental,
  logEquipmentTimeSheet,
  logEquipmentDailyShift,
  updateEquipmentDeployment,
  deleteEquipmentDeployment,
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
  Fuel,
  FileText,
  CheckCircle2,
  Calendar,
  Eye,
  Edit3,
  Trash2,
  AlertTriangle,
  X,
  User,
  Wrench,
} from "lucide-react";
import { SearchableSelect, SelectOption } from "@/components/common/SearchableSelect";
import { formatDeterministicDate } from "@/lib/dateUtils";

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

  const [selectedEquipmentId, setSelectedEquipmentId] = useState<string>(
    availableEquipment[0]?.id || ""
  );
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    projects[0]?.id || ""
  );

  const today = new Date().toISOString().split("T")[0];

  const equipmentOptions: SelectOption[] = availableEquipment.map((eq) => ({
    value: eq.id,
    label: `${eq.name} (${eq.plateNumber || "No Plate"})`,
    subLabel: `Category: ${eq.category}`,
    badge: eq.category,
    badgeColor: "blue",
  }));

  const projectOptions: SelectOption[] = projects.map((p) => ({
    value: p.id,
    label: `[${p.code}] ${p.name}`,
    subLabel: p.location ? `Location: ${p.location}` : undefined,
    badge: p.code,
    badgeColor: "emerald",
  }));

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
                <SearchableSelect
                  name="equipmentId"
                  value={selectedEquipmentId}
                  onChange={setSelectedEquipmentId}
                  options={equipmentOptions}
                  placeholder="Search available machinery by name or plate..."
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                  Destination Project Site *
                </label>
                <SearchableSelect
                  name="projectId"
                  value={selectedProjectId}
                  onChange={setSelectedProjectId}
                  options={projectOptions}
                  placeholder="Search project site by code or name..."
                  required
                />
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

  const [selectedDeploymentId, setSelectedDeploymentId] = useState<string>(
    activeDeployments[0]?.id || ""
  );
  const [selectedTargetProjectId, setSelectedTargetProjectId] = useState<string>(
    projects[0]?.id || ""
  );

  const today = new Date().toISOString().split("T")[0];

  const deploymentOptions: SelectOption[] = activeDeployments.map((dep) => ({
    value: dep.id,
    label: `${dep.equipment.name} (${dep.equipment.plateNumber || "No Plate"})`,
    subLabel: `Currently at: ${dep.project.name} • SMU: ${dep.meterReading ?? "N/A"}h`,
    badge: dep.project.name,
    badgeColor: "amber",
  }));

  const targetProjectOptions: SelectOption[] = projects.map((p) => ({
    value: p.id,
    label: `[${p.code}] ${p.name}`,
    badge: p.code,
    badgeColor: "emerald",
  }));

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
                <SearchableSelect
                  name="currentDeploymentId"
                  value={selectedDeploymentId}
                  onChange={setSelectedDeploymentId}
                  options={deploymentOptions}
                  placeholder="Search active machine by name, plate, or site..."
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                  Target Destination Project *
                </label>
                <SearchableSelect
                  name="targetProjectId"
                  value={selectedTargetProjectId}
                  onChange={setSelectedTargetProjectId}
                  options={targetProjectOptions}
                  placeholder="Search target project site..."
                  required
                />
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

  const [selectedEquipmentId, setSelectedEquipmentId] = useState<string>(
    availableEquipment[0]?.id || ""
  );
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    projects[0]?.id || ""
  );

  const equipmentOptions: SelectOption[] = availableEquipment.map((eq) => ({
    value: eq.id,
    label: `${eq.name} (${eq.plateNumber || "No Plate"})`,
    subLabel: `Category: ${eq.category}`,
    badge: eq.category,
    badgeColor: "blue",
  }));

  const projectOptions: SelectOption[] = projects.map((p) => ({
    value: p.id,
    label: `[${p.code}] ${p.name}`,
    badge: p.code,
    badgeColor: "emerald",
  }));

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
                    <SearchableSelect
                      name="equipmentId"
                      value={selectedEquipmentId}
                      onChange={setSelectedEquipmentId}
                      options={equipmentOptions}
                      placeholder="Search available machinery..."
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Subcontract Project / Account *</label>
                    <SearchableSelect
                      name="projectId"
                      value={selectedProjectId}
                      onChange={setSelectedProjectId}
                      options={projectOptions}
                      placeholder="Search project site..."
                      required
                    />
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
                    <span className="font-bold text-red-600">- 3% WHT:</span>
                    <span className="text-[11px] text-gray-500">Withholding Tax Remittance</span>
                    <input type="hidden" name="whtPercent" value="3.00" />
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

export interface ShiftModalDeploymentOption {
  id: string;
  equipmentId: string;
  projectId: string;
  operatorName?: string | null;
  closingSmu?: number | null;
  openingSmu?: number | null;
  equipment: {
    id: string;
    name: string;
    plateNumber?: string | null;
    category: string;
    equipmentCode: string;
  };
  project: {
    id: string;
    name: string;
    code: string;
    location?: string | null;
  };
}

export function LogDailyShiftModal({
  isOpen,
  onClose,
  deployment,
  activeDeployments = [],
}: {
  isOpen: boolean;
  onClose: () => void;
  deployment?: ShiftModalDeploymentOption | null;
  activeDeployments?: ShiftModalDeploymentOption[];
}) {
  const [selectedDepId, setSelectedDepId] = useState<string>(
    deployment?.id || (activeDeployments.length > 0 ? activeDeployments[0].id : "")
  );

  const activeDep = deployment || activeDeployments.find((d) => d.id === selectedDepId) || activeDeployments[0];

  const [openingSmu, setOpeningSmu] = useState<number>(
    activeDep?.closingSmu ? Number(activeDep.closingSmu) : activeDep?.openingSmu ? Number(activeDep.openingSmu) : 0
  );
  const [closingSmu, setClosingSmu] = useState<number>(
    activeDep?.closingSmu ? Number(activeDep.closingSmu) + 8 : (openingSmu > 0 ? openingSmu + 8 : 8)
  );
  const [idleHours, setIdleHours] = useState<number>(0);
  const [breakdownHours, setBreakdownHours] = useState<number>(0);
  const [fuelLiters, setFuelLiters] = useState<number>(0);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Auto-update opening SMU when deployment selection changes
  const handleDeploymentChange = (depId: string) => {
    setSelectedDepId(depId);
    const chosen = activeDeployments.find((d) => d.id === depId);
    if (chosen) {
      const oSmu = chosen.closingSmu ? Number(chosen.closingSmu) : chosen.openingSmu ? Number(chosen.openingSmu) : 0;
      setOpeningSmu(oSmu);
      setClosingSmu(oSmu > 0 ? oSmu + 8 : 8);
    }
  };

  const totalShiftHours = Math.max(0, parseFloat((closingSmu - openingSmu).toFixed(2)));
  const netWorkingHours = Math.max(0, parseFloat((totalShiftHours - idleHours - breakdownHours).toFixed(2)));
  const burnRate = netWorkingHours > 0 && fuelLiters > 0 ? (fuelLiters / netWorkingHours).toFixed(2) : null;

  const deploymentOptions: SelectOption[] = activeDeployments.map((d) => ({
    value: d.id,
    label: `${d.equipment.equipmentCode} — ${d.equipment.name} (${d.equipment.plateNumber || "No Plate"})`,
    subLabel: `Assigned Site: ${d.project.name} • Last SMU: ${d.closingSmu || d.openingSmu || 0}h`,
    badge: d.project.name,
    badgeColor: "amber",
  }));

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const res = await logEquipmentDailyShift(formData);

    setLoading(false);
    if (res.success) {
      onClose();
    } else {
      setError(res.message || "Failed to record daily machinery shift log.");
    }
  }

  if (!isOpen) return null;

  const todayStr = new Date().toISOString().split("T")[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-2xl w-full p-6 text-gray-900 dark:text-white my-8 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex justify-between items-start pb-4 border-b border-gray-100 dark:border-slate-800 mb-5">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 border border-amber-200 dark:border-amber-800">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold">Machinery Daily Shift Log & Fuel Requisition</h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                  Model ER-01 & FR-01
                </span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                የዕለት የማሽነሪ የሥራ ሰዓት፣ ስራ ፈት/ብልሽት እና የነዳጅ ወጪ ቫውቸር መመዝገቢያ
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-lg font-bold p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800"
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
          {/* Equipment Deployment Assignment */}
          {activeDeployments.length > 0 && (
            <div>
              <label className="block font-semibold mb-1 text-gray-700 dark:text-gray-300">
                Deployed Equipment Asset & Site *
              </label>
              <SearchableSelect
                name="deploymentId"
                value={selectedDepId}
                onChange={handleDeploymentChange}
                options={deploymentOptions}
                placeholder="Search deployed machinery or site..."
                required
              />
              <input type="hidden" name="equipmentId" value={activeDep?.equipmentId || ""} />
              <input type="hidden" name="projectId" value={activeDep?.projectId || ""} />
            </div>
          )}

          {/* Date, Shift Type, Station */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold mb-1">Shift Date (ቀን) *</label>
              <input
                type="date"
                name="logDate"
                required
                defaultValue={todayStr}
                className="w-full p-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Shift Type (የሥራ ፈረቃ) *</label>
              <select
                name="shiftType"
                defaultValue="DAY"
                required
                className="w-full p-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 font-medium"
              >
                <option value="DAY">☀️ Day Shift (መደበኛ የቀን ፈረቃ)</option>
                <option value="NIGHT">🌙 Night Shift (የሌሊት ፈረቃ)</option>
                <option value="OVERTIME">⚡ Overtime Shift (የትርፍ ሰዓት ፈረቃ)</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Working Station / Chainage (ጣቢያ)</label>
              <input
                type="text"
                name="workingStation"
                placeholder="e.g. Ch 14+200 - 16+500 / Borrow Pit 2"
                className="w-full p-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800"
              />
            </div>
          </div>

          {/* Operator Details & Activity */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold mb-1">Operator Name (የአሽከርካሪ ስም) *</label>
              <input
                type="text"
                name="operatorName"
                required
                defaultValue={activeDep?.operatorName || ""}
                placeholder="e.g. Ato Getachew Worku"
                className="w-full p-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 font-medium"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Operator Badge / Employee ID</label>
              <input
                type="text"
                name="operatorId"
                placeholder="e.g. TNT-OPR-042"
                className="w-full p-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Activity Description (የተከናወነ ተግባር) *</label>
              <input
                type="text"
                name="activityDesc"
                required
                placeholder="e.g. Embankment sub-base spreading & compaction"
                className="w-full p-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 font-medium"
              />
            </div>
          </div>

          {/* SMU Hours Telemetry Box */}
          <div className="p-3.5 bg-gray-50 dark:bg-slate-800/60 rounded-xl border border-gray-200 dark:border-slate-700 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-gray-800 dark:text-gray-200 flex items-center gap-1.5">
                <Gauge className="w-4 h-4 text-amber-500" />
                Hour Meter (SMU) Telemetry — የሰዓት ቆጣሪ መረጃ
              </span>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 font-mono font-bold text-[11px]">
                  Total Shift: {totalShiftHours} hrs
                </span>
                <span className="px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 font-mono font-bold text-[11px]">
                  Net Work: {netWorkingHours} hrs
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                  Opening SMU (መነሻ ሰዓት) *
                </label>
                <input
                  type="number"
                  step="0.1"
                  name="openingSmu"
                  required
                  value={openingSmu}
                  onChange={(e) => setOpeningSmu(parseFloat(e.target.value) || 0)}
                  className="w-full p-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                  Closing SMU (መጨረሻ ሰዓት) *
                </label>
                <input
                  type="number"
                  step="0.1"
                  name="closingSmu"
                  required
                  value={closingSmu}
                  onChange={(e) => setClosingSmu(parseFloat(e.target.value) || 0)}
                  className="w-full p-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                  Idle Hours (ስራ ፈት ሰዓት)
                </label>
                <input
                  type="number"
                  step="0.1"
                  name="idleHours"
                  value={idleHours}
                  onChange={(e) => setIdleHours(parseFloat(e.target.value) || 0)}
                  className="w-full p-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-amber-600"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                  Breakdown Hours (ብልሽት ሰዓት)
                </label>
                <input
                  type="number"
                  step="0.1"
                  name="breakdownHours"
                  value={breakdownHours}
                  onChange={(e) => setBreakdownHours(parseFloat(e.target.value) || 0)}
                  className="w-full p-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-red-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-[11px] font-semibold text-gray-500 mb-1">Idle Reason (የስራ ፈት ምክንያት)</label>
                <input
                  type="text"
                  name="idleReason"
                  placeholder="e.g. Heavy rain, standby awaiting tippers, survey setting-out"
                  className="w-full p-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-500 mb-1">Breakdown Reason (የብልሽት ምክንያት)</label>
                <input
                  type="text"
                  name="breakdownReason"
                  placeholder="e.g. Burst hydraulic hose, puncture, engine cooling check"
                  className="w-full p-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                />
              </div>
            </div>
            <input type="hidden" name="workingHours" value={netWorkingHours} />
          </div>

          {/* Fuel Requisition Voucher (Model FR-01) */}
          <div className="p-3.5 bg-blue-50/50 dark:bg-blue-950/20 rounded-xl border border-blue-200 dark:border-blue-900 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-blue-900 dark:text-blue-300 flex items-center gap-1.5">
                <Fuel className="w-4 h-4 text-blue-600" />
                Site Fuel Requisition & Consumption (Model FR-01) — የነዳጅ ወጪ ቫውቸር
              </span>
              {burnRate && (
                <span className="px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-900/60 text-blue-800 dark:text-blue-200 font-mono font-bold text-[11px]">
                  Burn Rate: {burnRate} L/hr
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-blue-900 dark:text-blue-300 mb-1">
                  Fuel Coupon / Voucher No (ኩፖን ቁጥር)
                </label>
                <input
                  type="text"
                  name="fuelCouponNo"
                  placeholder="e.g. FR-2026-0841"
                  className="w-full p-2 rounded-lg border border-blue-300 dark:border-blue-800 bg-white dark:bg-slate-900 font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-blue-900 dark:text-blue-300 mb-1">
                  Gas Oil / Diesel Supplied (ሊትር)
                </label>
                <input
                  type="number"
                  step="0.5"
                  name="fuelLiters"
                  value={fuelLiters}
                  onChange={(e) => setFuelLiters(parseFloat(e.target.value) || 0)}
                  placeholder="e.g. 180.0"
                  className="w-full p-2 rounded-lg border border-blue-300 dark:border-blue-800 bg-white dark:bg-slate-900 font-mono font-bold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-blue-900 dark:text-blue-300 mb-1">
                  Fuel Dispenser / Mobile Bowser Ref
                </label>
                <input
                  type="text"
                  name="dispenserRef"
                  placeholder="e.g. Mobile Bowser Truck #03"
                  className="w-full p-2 rounded-lg border border-blue-300 dark:border-blue-800 bg-white dark:bg-slate-900"
                />
              </div>
            </div>
          </div>

          {/* Haulage & Trips (Optional for tippers/haulers) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3 bg-gray-50/50 dark:bg-slate-800/40 rounded-xl border border-gray-200 dark:border-slate-800">
            <div>
              <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                Haulage Trips Count (የጉዞ ብዛት)
              </label>
              <input
                type="number"
                name="tripsCount"
                defaultValue={0}
                placeholder="0"
                className="w-full p-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                Hauled Distance (የተጓዘው ርቀት - ኪሎ ሜትር)
              </label>
              <input
                type="number"
                step="0.1"
                name="hauledDistanceKm"
                placeholder="e.g. 45.0"
                className="w-full p-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
              />
            </div>
          </div>

          {/* Signatures & Approvals */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold mb-1">Site Timekeeper (ሰዓት መዝጋቢ)</label>
              <input
                type="text"
                name="verifiedBy"
                defaultValue="Ato Sisay Bekele (Site Timekeeper)"
                className="w-full p-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Project Site Engineer (ሳይት መሐንዲስ)</label>
              <input
                type="text"
                name="approvedBy"
                defaultValue="Eng. Tewodros Haile (Project Engineer)"
                className="w-full p-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Remarks / Note (አስተያየት)</label>
              <input
                type="text"
                name="remarks"
                placeholder="Shift completed normally"
                className="w-full p-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800"
              />
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex justify-end gap-3 pt-3 border-t border-gray-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl text-sm font-semibold transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-sm font-semibold shadow-md flex items-center gap-2 disabled:opacity-50 transition"
            >
              {loading ? "Recording Shift..." : "Save Shift & Fuel Requisition"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ViewDeploymentModal({ deployment }: { deployment: any }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 rounded-lg transition"
        title="View Full Deployment Specification & SMU"
      >
        <Eye className="w-3.5 h-3.5" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="flex justify-between items-start pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600">
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-gray-900 dark:text-white">
                      {deployment.equipment?.name || "Equipment Deployment"}
                    </h3>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        deployment.status === "ACTIVE"
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                          : deployment.status === "TRANSFERRED"
                          ? "bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300"
                          : "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      {deployment.status}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 font-mono">
                    Plate: {deployment.equipment?.plateNumber || "No Plate"} • {deployment.equipment?.category || "Heavy Machinery"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="py-4 space-y-4 text-xs">
              {/* Site & Project Linkage */}
              <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60 space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-500">Assigned Project:</span>
                  <span className="font-bold text-gray-900 dark:text-white text-right">
                    {deployment.project?.name || "Unassigned"} ({deployment.project?.code || "PRJ"})
                  </span>
                </div>
                {deployment.location && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Site Location / Station:</span>
                    <span className="font-semibold text-gray-800 dark:text-gray-200">{deployment.location}</span>
                  </div>
                )}
                {deployment.operatorName && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Machine Operator:</span>
                    <span className="font-semibold text-gray-800 dark:text-gray-200">{deployment.operatorName}</span>
                  </div>
                )}
              </div>

              {/* Timeline & Duration */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-100 dark:border-slate-700/40">
                  <span className="text-[10px] text-gray-500 font-bold uppercase">Mobilization Date</span>
                  <p className="font-mono font-bold text-xs text-gray-900 dark:text-white mt-1">
                    {formatDeterministicDate(deployment.deployDate)}
                  </p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-100 dark:border-slate-700/40">
                  <span className="text-[10px] text-gray-500 font-bold uppercase">Demobilization Date</span>
                  <p className="font-mono font-bold text-xs text-gray-900 dark:text-white mt-1">
                    {deployment.returnDate ? formatDeterministicDate(deployment.returnDate) : "Currently on Site"}
                  </p>
                </div>
              </div>

              {/* SMU & Operational Telemetry */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-3 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-100 dark:border-slate-700/40 text-center">
                  <p className="text-[10px] text-gray-500 font-bold uppercase">Opening SMU</p>
                  <p className="font-mono font-bold text-xs text-gray-800 dark:text-gray-200 mt-1">
                    {deployment.meterReading ? `${Number(deployment.meterReading).toLocaleString()} hrs` : "—"}
                  </p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-100 dark:border-slate-700/40 text-center">
                  <p className="text-[10px] text-gray-500 font-bold uppercase">Rental Rate</p>
                  <p className="font-mono font-bold text-xs text-blue-600 dark:text-blue-400 mt-1">
                    {deployment.rentalRate ? `ETB ${Number(deployment.rentalRate).toLocaleString()}/hr` : "Internal"}
                  </p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-100 dark:border-slate-700/40 text-center">
                  <p className="text-[10px] text-gray-500 font-bold uppercase">Working Hours</p>
                  <p className="font-mono font-bold text-xs text-emerald-600 dark:text-emerald-400 mt-1">
                    {deployment.totalWorkingHours ? `${Number(deployment.totalWorkingHours).toLocaleString()} hrs` : "0 hrs"}
                  </p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-100 dark:border-slate-700/40 text-center">
                  <p className="text-[10px] text-gray-500 font-bold uppercase">Fuel Supplied</p>
                  <p className="font-mono font-bold text-xs text-amber-600 dark:text-amber-400 mt-1">
                    {deployment.fuelSuppliedLiters ? `${Number(deployment.fuelSuppliedLiters).toLocaleString()} L` : "—"}
                  </p>
                </div>
              </div>

              {/* Commercial Client Info (if external lease) */}
              {deployment.customerName && (
                <div className="p-3 bg-blue-50/50 dark:bg-blue-950/30 rounded-xl border border-blue-100 dark:border-blue-900/40 space-y-1">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Commercial Client / Lessee:</span>
                    <span className="font-bold text-gray-900 dark:text-white">{deployment.customerName}</span>
                  </div>
                  {deployment.customerTin && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Customer TIN:</span>
                      <span className="font-mono text-gray-800 dark:text-gray-200">{deployment.customerTin}</span>
                    </div>
                  )}
                  {deployment.durationDays && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Contract Duration:</span>
                      <span className="font-semibold text-gray-800 dark:text-gray-200">{deployment.durationDays} Days</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-4 py-2 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 font-semibold rounded-xl text-xs transition-colors"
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

export function EditDeploymentModal({
  deployment,
  projects,
}: {
  deployment: any;
  projects: Array<{ id: string; name: string; code: string }>;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const router = useRouter();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const formData = new FormData(e.currentTarget);
    formData.set("id", deployment.id);

    startTransition(async () => {
      const res = await updateEquipmentDeployment(formData);
      if (res.success) {
        setSuccess(res.message || "Equipment deployment successfully updated.");
        setTimeout(() => {
          setIsOpen(false);
          setSuccess(null);
          router.refresh();
        }, 800);
      } else {
        setError(res.message || "Failed to update equipment deployment.");
      }
    });
  };

  const deployDateDefault = deployment.deployDate
    ? new Date(deployment.deployDate).toISOString().slice(0, 10)
    : "";
  const returnDateDefault = deployment.returnDate
    ? new Date(deployment.returnDate).toISOString().slice(0, 10)
    : "";

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 rounded-lg transition"
        title="Edit Deployment Parameters"
      >
        <Edit3 className="w-3.5 h-3.5" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-start pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Edit Equipment Deployment
                  </h3>
                  <p className="text-xs text-gray-500 font-mono">
                    {deployment.equipment?.name} ({deployment.equipment?.plateNumber || "No Plate"})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="py-4 space-y-4 text-xs">
              {error && (
                <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl text-red-600 dark:text-red-300 font-medium">
                  {error}
                </div>
              )}
              {success && (
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-emerald-600 dark:text-emerald-300 font-medium flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span>{success}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Destination Project Site
                  </label>
                  <select
                    name="projectId"
                    defaultValue={deployment.projectId}
                    className="w-full p-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white text-xs"
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code} - {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Deployment Status
                  </label>
                  <select
                    name="status"
                    defaultValue={deployment.status}
                    className="w-full p-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white text-xs"
                  >
                    <option value="ACTIVE">ACTIVE (On-Site Working)</option>
                    <option value="RETURNED">RETURNED (Demobilized to Yard)</option>
                    <option value="TRANSFERRED">TRANSFERRED (Re-assigned Site)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Mobilization Date
                  </label>
                  <input
                    type="date"
                    name="deployDate"
                    defaultValue={deployDateDefault}
                    className="w-full p-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white text-xs"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Demobilization Date
                  </label>
                  <input
                    type="date"
                    name="returnDate"
                    defaultValue={returnDateDefault}
                    className="w-full p-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Opening Meter / SMU (hrs)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="meterReading"
                    defaultValue={Number(deployment.meterReading || 0)}
                    className="w-full p-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Rental Rate (ETB / hr)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="rentalRate"
                    defaultValue={Number(deployment.rentalRate || 0)}
                    className="w-full p-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white text-xs font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Assigned Operator
                  </label>
                  <input
                    type="text"
                    name="operatorName"
                    defaultValue={deployment.operatorName || ""}
                    placeholder="e.g. Abebe Balcha"
                    className="w-full p-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white text-xs"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Work Location / Station
                  </label>
                  <input
                    type="text"
                    name="location"
                    defaultValue={deployment.location || ""}
                    placeholder="e.g. Quarry Pit 2, Ch 12+500"
                    className="w-full p-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Commercial Client Name (if leased)
                  </label>
                  <input
                    type="text"
                    name="customerName"
                    defaultValue={deployment.customerName || ""}
                    placeholder="e.g. Oromia Roads Authority"
                    className="w-full p-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white text-xs"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Client TIN
                  </label>
                  <input
                    type="text"
                    name="customerTin"
                    defaultValue={deployment.customerTin || ""}
                    placeholder="e.g. 0018274628"
                    className="w-full p-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white text-xs font-mono"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 font-semibold rounded-xl text-xs transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-colors disabled:opacity-50"
                >
                  {isPending ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function DeleteDeploymentButton({
  deploymentId,
  equipmentName,
  projectName,
  status,
  shiftCount = 0,
}: {
  deploymentId: string;
  equipmentName: string;
  projectName: string;
  status: string;
  shiftCount?: number;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const hasShifts = shiftCount > 0;

  const handleDelete = () => {
    setError(null);
    startTransition(async () => {
      const res = await deleteEquipmentDeployment(deploymentId);
      if (res.success) {
        setIsOpen(false);
        router.refresh();
      } else {
        setError(res.message || "Failed to delete equipment deployment.");
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 rounded-lg transition"
        title="Delete Equipment Deployment"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3 pb-3 border-b border-gray-100 dark:border-slate-800 text-rose-600">
              <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  Delete Deployment Record
                </h3>
                <p className="text-xs text-gray-500 font-mono">
                  {equipmentName} • {projectName}
                </p>
              </div>
            </div>

            <div className="py-4 space-y-3 text-xs">
              {hasShifts ? (
                <div className="p-3 bg-amber-50 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200">
                  <p className="font-bold">Active Shift Records Present</p>
                  <p className="mt-1">
                    This deployment record is linked to <strong className="font-mono">{shiftCount}</strong> recorded shift logs.
                    To preserve equipment hour-meter audit trails, all shift logs must be deleted before this deployment can be removed.
                  </p>
                </div>
              ) : (
                <>
                  <p className="text-gray-600 dark:text-gray-300">
                    Are you sure you want to permanently delete this equipment deployment record?
                  </p>
                  <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl border border-gray-200 dark:border-slate-700/60 space-y-1">
                    <p className="font-bold text-gray-800 dark:text-gray-200">{equipmentName}</p>
                    <p className="text-gray-500">Assigned Site: {projectName}</p>
                    <p className="text-gray-500">Status: {status}</p>
                  </div>
                  {status === "ACTIVE" && (
                    <p className="text-emerald-600 dark:text-emerald-400 font-semibold text-[11px]">
                      ✓ Machine operational status will be automatically restored to "AVAILABLE" in the master equipment directory.
                    </p>
                  )}
                </>
              )}

              {error && (
                <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl text-red-600 dark:text-red-300 font-medium">
                  {error}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-4 py-2 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 font-semibold rounded-xl text-xs transition-colors"
              >
                Cancel
              </button>
              {!hasShifts && (
                <button
                  type="button"
                  disabled={isPending}
                  onClick={handleDelete}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs transition-colors disabled:opacity-50"
                >
                  {isPending ? "Deleting..." : "Confirm Delete"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}



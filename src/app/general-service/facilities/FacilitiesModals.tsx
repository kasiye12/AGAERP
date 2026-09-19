"use client";

import { useState } from "react";
import {
  logUtilityBill,
  payUtilityBill,
  registerServiceStaff,
  assignShift,
  completeShift,
  createFacilityRequest,
  updateFacilityRequestStatus,
} from "./actions";
import {
  Plus,
  Zap,
  Shield,
  Wrench,
  CheckCircle,
  XCircle,
  AlertCircle,
  Clock,
  UserPlus,
  Calendar,
  Check,
  Building,
} from "lucide-react";

export function LogUtilityBillModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const res = await logUtilityBill(formData);

    setLoading(false);
    if (res.success) {
      setIsOpen(false);
    } else {
      setError(res.message || "Failed to log utility bill");
    }
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-200 rounded-lg shadow-sm font-semibold text-sm hover:bg-gray-50 dark:hover:bg-slate-700 transition"
      >
        <Zap className="w-4 h-4 text-amber-500" />
        Log Utility Bill
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-lg w-full p-6 text-gray-900 dark:text-white">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-slate-800 mb-5">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 border border-amber-200 dark:border-amber-800">
                  <Zap className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">Log Utility Invoice</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Record municipal or corporate utility expense</p>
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
                  Utility Category *
                </label>
                <select
                  name="utilityType"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none"
                >
                  <option value="ELECTRICITY">Electricity (Ethiopian Electric Utility - EEU)</option>
                  <option value="WATER">Water Supply (Addis Ababa Water & Sewerage - AAWSA)</option>
                  <option value="INTERNET">Broadband Internet (Ethio Telecom Fiber)</option>
                  <option value="TELEPHONE">Telecom & Landlines (Ethio Telecom)</option>
                  <option value="GENERATOR_FUEL">HQ Backup Generator Fuel (Diesel)</option>
                  <option value="WASTE_MANAGEMENT">Sanitation & Waste Management</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Billing Period *
                  </label>
                  <input
                    type="text"
                    name="billingPeriod"
                    required
                    placeholder="e.g. September 2026"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Amount (ETB) *
                  </label>
                  <input
                    type="number"
                    name="amount"
                    step="0.01"
                    min="1"
                    required
                    placeholder="0.00"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                  Payment Due Date *
                </label>
                <input
                  type="date"
                  name="dueDate"
                  required
                  defaultValue={new Date(Date.now() + 14 * 86400000).toISOString().split("T")[0]}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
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
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-sm font-semibold shadow flex items-center gap-2 disabled:opacity-50"
                >
                  {loading ? "Recording..." : "Save Invoice"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function PayBillButton({ billId, amount }: { billId: string; amount: number }) {
  const [loading, setLoading] = useState(false);

  async function handlePay() {
    if (!confirm(`Confirm disbursement & settlement of ${amount.toLocaleString()} ETB for this utility invoice?`)) {
      return;
    }
    setLoading(true);
    const fd = new FormData();
    fd.append("billId", billId);
    await payUtilityBill(fd);
    setLoading(false);
  }

  return (
    <button
      onClick={handlePay}
      disabled={loading}
      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-sm transition flex items-center gap-1.5 disabled:opacity-50"
    >
      <Check className="w-3.5 h-3.5" />
      {loading ? "Settling..." : "Mark Paid"}
    </button>
  );
}

export function RegisterStaffModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [employmentType, setEmploymentType] = useState("IN_HOUSE");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const res = await registerServiceStaff(formData);

    setLoading(false);
    if (res.success) {
      setIsOpen(false);
    } else {
      setError(res.message || "Failed to register staff");
    }
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-200 rounded-lg shadow-sm font-semibold text-sm hover:bg-gray-50 dark:hover:bg-slate-700 transition"
      >
        <UserPlus className="w-4 h-4 text-indigo-500" />
        Register Staff
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-lg w-full p-6 text-gray-900 dark:text-white">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-slate-800 mb-5">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 border border-indigo-200 dark:border-indigo-800">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">Register Facility Staff</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Onboard security guard or janitorial staff</p>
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
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    First Name *
                  </label>
                  <input
                    type="text"
                    name="firstName"
                    required
                    placeholder="e.g. Almaz"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Last Name *
                  </label>
                  <input
                    type="text"
                    name="lastName"
                    required
                    placeholder="e.g. Tesfaye"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                  Designated Role *
                </label>
                <select
                  name="role"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  <option value="SECURITY_GUARD">Security Guard (Compound / Gate Sentinel)</option>
                  <option value="CLEANER">Janitor / Cleaning Specialist</option>
                  <option value="ELECTRICIAN">Facility Maintenance Electrician</option>
                  <option value="PLUMBER">Facility Maintenance Plumber</option>
                  <option value="FACILITY_SUPERVISOR">General Services Field Supervisor</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                  Employment Arrangement *
                </label>
                <select
                  name="employmentType"
                  value={employmentType}
                  onChange={(e) => setEmploymentType(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  <option value="IN_HOUSE">In-House (Direct TNT Payroll)</option>
                  <option value="OUTSOURCED">Outsourced (Subcontracted Agency)</option>
                </select>
              </div>

              {employmentType === "OUTSOURCED" && (
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Security / Janitorial Agency Name *
                  </label>
                  <input
                    type="text"
                    name="agencyName"
                    required
                    placeholder="e.g. Addis Guard Security Plc or Lion Cleaning"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
              )}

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
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold shadow flex items-center gap-2 disabled:opacity-50"
                >
                  {loading ? "Registering..." : "Complete Registration"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function AssignShiftModal({
  staffList,
}: {
  staffList: Array<{ id: string; staffCode: string; firstName: string; lastName: string; role: string }>;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const res = await assignShift(formData);

    setLoading(false);
    if (res.success) {
      setIsOpen(false);
    } else {
      setError(res.message || "Failed to assign shift");
    }
  }

  // Helper defaults: start now, end 12 hours from now
  const now = new Date();
  const startTimeDefault = now.toISOString().slice(0, 16);
  const endTimeDefault = new Date(now.getTime() + 12 * 3600000).toISOString().slice(0, 16);

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg shadow-sm font-semibold text-sm transition"
      >
        <Calendar className="w-4 h-4" />
        Assign Staff Shift
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-lg w-full p-6 text-gray-900 dark:text-white">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-slate-800 mb-5">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 border border-indigo-200 dark:border-indigo-800">
                  <Shield className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">Assign Duty Shift</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Deploy staff to guard post or facility zone</p>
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
                  Service Staff Personnel *
                </label>
                <select
                  name="staffId"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  {staffList.map((s) => (
                    <option key={s.id} value={s.id}>
                      [{s.staffCode}] {s.firstName} {s.lastName} ({s.role.replace("_", " ")})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                  Deployment Post / Location *
                </label>
                <input
                  type="text"
                  name="location"
                  required
                  placeholder="e.g. HQ Main Gate 1, Bole Workshop Depot, CMC Compound"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                  Shift Schedule Type *
                </label>
                <select
                  name="shiftType"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  <option value="DAY">DAY SHIFT (06:00 - 18:00)</option>
                  <option value="NIGHT">NIGHT SHIFT (18:00 - 06:00)</option>
                  <option value="WEEKEND">24-HOUR WEEKEND STANDBY</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Start Time *
                  </label>
                  <input
                    type="datetime-local"
                    name="startTime"
                    required
                    defaultValue={startTimeDefault}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    End Time *
                  </label>
                  <input
                    type="datetime-local"
                    name="endTime"
                    required
                    defaultValue={endTimeDefault}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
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
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold shadow flex items-center gap-2 disabled:opacity-50"
                >
                  {loading ? "Scheduling..." : "Assign Shift"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function CompleteShiftButton({ shiftId, currentStatus }: { shiftId: string; currentStatus: string }) {
  const [loading, setLoading] = useState(false);

  async function handleAction(status: "COMPLETED" | "MISSED") {
    setLoading(true);
    const fd = new FormData();
    fd.append("shiftId", shiftId);
    fd.append("status", status);
    await completeShift(fd);
    setLoading(false);
  }

  if (currentStatus === "COMPLETED") {
    return (
      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
        <CheckCircle className="w-3.5 h-3.5" /> Finished
      </span>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={() => handleAction("COMPLETED")}
        disabled={loading}
        title="Mark Shift Completed"
        className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-bold shadow-sm transition disabled:opacity-50"
      >
        Complete
      </button>
      <button
        onClick={() => handleAction("MISSED")}
        disabled={loading}
        title="Mark Shift Missed / Absent"
        className="px-2.5 py-1 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800 hover:bg-rose-100 rounded text-[11px] font-bold transition disabled:opacity-50"
      >
        Missed
      </button>
    </div>
  );
}

export function NewFacilityRequestModal({
  users,
}: {
  users: Array<{ id: string; firstName: string; lastName: string }>;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const res = await createFacilityRequest(formData);

    setLoading(false);
    if (res.success) {
      setIsOpen(false);
    } else {
      setError(res.message || "Failed to create facility ticket");
    }
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 px-3.5 py-2 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-lg shadow-sm font-semibold text-sm hover:bg-slate-800 dark:hover:bg-slate-100 transition"
      >
        <Wrench className="w-4 h-4" />
        New Maintenance Ticket
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-lg w-full p-6 text-gray-900 dark:text-white">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-slate-800 mb-5">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 border border-blue-200 dark:border-blue-800">
                  <Wrench className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">New Facility / Maintenance Ticket</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Log repairs, office supplies, or IT support request</p>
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
                  Request Title *
                </label>
                <input
                  type="text"
                  name="title"
                  required
                  placeholder="e.g. Conference Room B Projector Malfunction"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Category *
                  </label>
                  <select
                    name="category"
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  >
                    <option value="OFFICE_MAINTENANCE">Office Maintenance & Furniture</option>
                    <option value="IT_SUPPORT">IT & Networking Support</option>
                    <option value="ELECTRICAL">Electrical & Lighting</option>
                    <option value="PLUMBING">Plumbing & Water Fixtures</option>
                    <option value="CLEANING">Deep Cleaning / Janitorial</option>
                    <option value="SECURITY">Access Control & Physical Security</option>
                    <option value="SUPPLIES">Stationery & Office Supplies</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Requesting Personnel *
                  </label>
                  <select
                    name="requestorId"
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  >
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.firstName} {u.lastName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                  Detailed Issue Description *
                </label>
                <textarea
                  name="description"
                  required
                  rows={3}
                  placeholder="Describe location, symptoms, urgency, and specific assistance required..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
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
                  {loading ? "Submitting..." : "Submit Ticket"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function UpdateTicketStatusButton({
  requestId,
  currentStatus,
}: {
  requestId: string;
  currentStatus: string;
}) {
  const [loading, setLoading] = useState(false);

  async function handleUpdate(status: "IN_PROGRESS" | "RESOLVED") {
    setLoading(true);
    const fd = new FormData();
    fd.append("requestId", requestId);
    fd.append("status", status);
    await updateFacilityRequestStatus(fd);
    setLoading(false);
  }

  if (currentStatus === "RESOLVED") {
    return (
      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
        <CheckCircle className="w-3.5 h-3.5" /> Resolved
      </span>
    );
  }

  return (
    <div className="flex items-center gap-2">
      {currentStatus === "OPEN" && (
        <button
          onClick={() => handleUpdate("IN_PROGRESS")}
          disabled={loading}
          className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-white rounded text-[11px] font-bold shadow-sm transition disabled:opacity-50"
        >
          Dispatch
        </button>
      )}
      <button
        onClick={() => handleUpdate("RESOLVED")}
        disabled={loading}
        className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-bold shadow-sm transition disabled:opacity-50"
      >
        Resolve
      </button>
    </div>
  );
}

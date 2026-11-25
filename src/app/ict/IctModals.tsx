"use client";

import React, { useState } from "react";
import {
  X,
  Plus,
  Wrench,
  Laptop,
  CheckCircle2,
  AlertCircle,
  Package,
  Layers,
  ArrowRightLeft,
  Printer,
  FileText,
  Clock,
  Shield,
  Star,
  HardHat,
  Monitor,
  Wifi,
  Headphones,
} from "lucide-react";
import {
  ICT_TICKET_CATEGORIES,
  ICT_TICKET_PRIORITIES,
  ICT_TICKET_STATUSES,
  ICT_ASSET_CATEGORIES,
  ICT_ASSET_CONDITIONS,
  ICT_ASSET_STATUSES,
  ICT_MAINTENANCE_TYPES,
  ICT_INVENTORY_CATEGORIES,
  ICT_INSTALLATION_TYPES,
} from "@/lib/ictConstants";
import {
  createIctTicket,
  updateIctTicketStatus,
  assignIctTicket,
  resolveIctTicket,
  closeIctTicket,
  createIctAsset,
  updateIctAsset,
  transferIctAsset,
  createIctMaintenanceJob,
  completeIctMaintenanceJob,
  createIctInventoryItem,
  receiveIctStock,
  issueIctStock,
  createIctInstallation,
  completeIctInstallation,
} from "./actions";
import { useCompanySettings } from "@/components/common/useCompanySettings";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  projects?: Array<{ id: string; name: string; code: string }>;
  employees?: Array<{ id: string; firstName: string; lastName: string; employeeCode: string; department?: string }>;
  assets?: Array<any>;
  items?: Array<any>;
  tickets?: Array<any>;
  maintenanceJobs?: Array<any>;
}

// =========================================================================
// 1. NEW ICT TICKET MODAL
// =========================================================================
export function NewTicketModal({
  isOpen,
  onClose,
  projects = [],
  assets = [],
}: ModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const form = e.currentTarget;
    const formData = new FormData(form);

    const res = await createIctTicket(formData);
    setLoading(false);
    if (!res.success) {
      setError(res.message || "Failed to submit ticket.");
    } else {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-2xl w-full shadow-2xl overflow-hidden my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-sky-500/10 text-sky-600 dark:text-sky-400 rounded-lg">
              <Headphones className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white">Submit ICT Support Ticket</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">የአይሲቲ ድጋፍና አገልግሎት መጠየቂያ ቅጽ</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mx-6 mt-4 p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-lg flex items-center gap-2 text-red-600 dark:text-red-400 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
              Problem Title / Subject *
            </label>
            <input
              name="title"
              required
              placeholder="e.g. AutoCAD crashing on large drawing / Printer paper jam / Site internet offline"
              className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Category *
              </label>
              <select
                name="category"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-sky-500"
              >
                {ICT_TICKET_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label} ({cat.amharic})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Priority *
              </label>
              <select
                name="priority"
                defaultValue="MEDIUM"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-sky-500"
              >
                {ICT_TICKET_PRIORITIES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label} - {p.amharic}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Requester Name *
              </label>
              <input
                name="requesterName"
                required
                placeholder="Full Name"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Phone Number
              </label>
              <input
                name="requesterPhone"
                placeholder="+251 9..."
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Department
              </label>
              <input
                name="department"
                placeholder="e.g. Engineering / Finance"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Location
              </label>
              <input
                name="location"
                defaultValue="Head Office"
                placeholder="e.g. 2nd Floor Office / Bole Site"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Project Site (Optional)
              </label>
              <select
                name="projectId"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="">Head Office / General</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    [{p.code}] {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Affected ICT Asset (Optional)
              </label>
              <select
                name="assetId"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="">None / Not Registered</option>
                {assets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.assetCode} - {a.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
              Detailed Description & Symptoms *
            </label>
            <textarea
              name="description"
              required
              rows={4}
              placeholder="Describe what occurred, any error messages displayed, troubleshooting attempted, and urgent deadlines..."
              className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-sm font-medium text-white bg-sky-600 hover:bg-sky-700 disabled:opacity-50 rounded-lg flex items-center gap-2"
            >
              {loading ? "Submitting..." : "Submit Ticket"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// =========================================================================
// 2. MANAGE TICKET MODAL
// =========================================================================
export function ManageTicketModal({
  isOpen,
  onClose,
  ticket,
}: {
  isOpen: boolean;
  onClose: () => void;
  ticket: any;
}) {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(ticket?.status || "NEW");
  const [diagnosis, setDiagnosis] = useState(ticket?.diagnosis || "");
  const [resolutionNotes, setResolutionNotes] = useState(ticket?.resolutionNotes || "");
  const [assignedToName, setAssignedToName] = useState(ticket?.assignedToName || "");
  const [feedbackRating, setFeedbackRating] = useState(ticket?.feedbackRating || 5);

  if (!isOpen || !ticket) return null;

  async function handleUpdateStatus() {
    setLoading(true);
    await updateIctTicketStatus(ticket.id, status, diagnosis, resolutionNotes);
    setLoading(false);
    onClose();
  }

  async function handleAssign() {
    if (!assignedToName) return;
    setLoading(true);
    await assignIctTicket(ticket.id, null, assignedToName);
    setLoading(false);
    onClose();
  }

  async function handleResolve() {
    if (!diagnosis || !resolutionNotes) {
      alert("Please provide diagnosis and actions taken/resolution notes.");
      return;
    }
    setLoading(true);
    await resolveIctTicket(ticket.id, diagnosis, resolutionNotes);
    setLoading(false);
    onClose();
  }

  async function handleCloseTicket() {
    setLoading(true);
    await closeIctTicket(ticket.id, true, feedbackRating);
    setLoading(false);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-2xl w-full shadow-2xl overflow-hidden my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300">
                {ticket.ticketNumber}
              </span>
              <span className="text-xs font-medium text-slate-500">
                {ticket.ethiopianDate || new Date(ticket.createdAt).toLocaleDateString()}
              </span>
            </div>
            <h3 className="font-semibold text-slate-900 dark:text-white mt-1">{ticket.title}</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {/* Metadata pill grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg text-xs">
            <div>
              <span className="text-slate-400 block">Category</span>
              <span className="font-medium text-slate-800 dark:text-slate-200">{ticket.category}</span>
            </div>
            <div>
              <span className="text-slate-400 block">Priority</span>
              <span className="font-medium text-slate-800 dark:text-slate-200">{ticket.priority}</span>
            </div>
            <div>
              <span className="text-slate-400 block">Requester</span>
              <span className="font-medium text-slate-800 dark:text-slate-200">{ticket.requesterName}</span>
            </div>
            <div>
              <span className="text-slate-400 block">Location</span>
              <span className="font-medium text-slate-800 dark:text-slate-200">{ticket.location || "N/A"}</span>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 block mb-1">Problem Description</label>
            <p className="text-sm text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-lg border border-slate-100 dark:border-slate-800 whitespace-pre-wrap">
              {ticket.description}
            </p>
          </div>

          {/* Assignment Section */}
          <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 block mb-2">
              Assigned ICT Technician
            </label>
            <div className="flex gap-2">
              <input
                value={assignedToName}
                onChange={(e) => setAssignedToName(e.target.value)}
                placeholder="Enter Technician / Systems Admin Name"
                className="flex-1 px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={handleAssign}
                disabled={loading || !assignedToName}
                className="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50"
              >
                Assign
              </button>
            </div>
          </div>

          {/* Troubleshooting & Diagnosis */}
          <div className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-4">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 block mb-1">
                Root Cause Diagnosis & Troubleshooting Details
              </label>
              <textarea
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                rows={2}
                placeholder="Detail technical cause, faulty components, test pings, logs, or diagnostic codes..."
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 block mb-1">
                Resolution & Actions Taken
              </label>
              <textarea
                value={resolutionNotes}
                onChange={(e) => setResolutionNotes(e.target.value)}
                rows={2}
                placeholder="Detail replacement parts used, re-installation, configuration changes, or preventive advice given..."
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {/* Status & Actions Bar */}
          <div className="border-t border-slate-200 dark:border-slate-800 pt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">Status:</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="px-3 py-1.5 text-xs font-semibold border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                {ICT_TICKET_STATUSES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label} ({s.amharic})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleUpdateStatus}
                disabled={loading}
                className="px-3 py-1.5 text-xs font-semibold bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-300 rounded-lg"
              >
                Save Status
              </button>
            </div>

            <div className="flex items-center gap-2">
              {ticket.status !== "RESOLVED" && ticket.status !== "CLOSED" && (
                <button
                  type="button"
                  onClick={handleResolve}
                  disabled={loading}
                  className="px-3 py-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center gap-1"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Mark Resolved
                </button>
              )}

              {ticket.status === "RESOLVED" && (
                <button
                  type="button"
                  onClick={handleCloseTicket}
                  disabled={loading}
                  className="px-3 py-1.5 text-xs font-semibold bg-slate-800 hover:bg-slate-950 text-white rounded-lg flex items-center gap-1"
                >
                  Confirm & Close Ticket
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// 3. NEW ICT ASSET MODAL
// =========================================================================
export function NewAssetModal({
  isOpen,
  onClose,
  projects = [],
  employees = [],
}: ModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const form = e.currentTarget;
    const formData = new FormData(form);

    const res = await createIctAsset(formData);
    setLoading(false);
    if (!res.success) {
      setError(res.message || "Failed to register ICT asset.");
    } else {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-2xl w-full shadow-2xl overflow-hidden my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 rounded-lg">
              <Laptop className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white">Register ICT Equipment / Asset</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">የአይሲቲ መሣሪያዎችና ንብረቶች መመዝገቢያ</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mx-6 mt-4 p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-lg flex items-center gap-2 text-red-600 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Asset Name *
              </label>
              <input
                name="name"
                required
                placeholder="e.g. Dell OptiPlex 7080 Workstation"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Category *
              </label>
              <select
                name="category"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                {ICT_ASSET_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label} ({cat.amharic})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Brand
              </label>
              <input
                name="brand"
                placeholder="e.g. HP / Dell / Hikvision"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Model Number
              </label>
              <input
                name="model"
                placeholder="e.g. ProBook 450 G9"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Serial Number
              </label>
              <input
                name="serialNumber"
                placeholder="e.g. 5CD23489P1"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                IP Address (if networked)
              </label>
              <input
                name="ipAddress"
                placeholder="e.g. 192.168.1.50"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                MAC Address
              </label>
              <input
                name="macAddress"
                placeholder="e.g. 00:1B:44:11:3A:B7"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
              Technical Specifications
            </label>
            <input
              name="specs"
              placeholder="e.g. Intel Core i7 12th Gen, 16GB DDR4 RAM, 512GB SSD, Windows 11 Pro"
              className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Purchase Cost (ETB)
              </label>
              <input
                type="number"
                step="0.01"
                name="purchaseCost"
                placeholder="0.00"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Purchase Date
              </label>
              <input
                type="date"
                name="purchaseDate"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Warranty Expiry
              </label>
              <input
                type="date"
                name="warrantyExpiry"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Condition *
              </label>
              <select
                name="condition"
                defaultValue="GOOD"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                {ICT_ASSET_CONDITIONS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label} ({c.amharic})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Operational Status *
              </label>
              <select
                name="status"
                defaultValue="ACTIVE"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                {ICT_ASSET_STATUSES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label} ({s.amharic})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Current Location
              </label>
              <input
                name="currentLocation"
                defaultValue="Head Office"
                placeholder="e.g. 3rd Floor / Modjo Camp"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Department
              </label>
              <input
                name="department"
                placeholder="e.g. Engineering / HR"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Project Site
              </label>
              <select
                name="projectId"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="">Head Office / Unassigned</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    [{p.code}] {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
              Assigned Employee (Custodian)
            </label>
            <select
              name="assignedEmployeeId"
              className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            >
              <option value="">Shared / Department Asset</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.firstName} {e.lastName} ({e.employeeCode}) - {e.department || "Staff"}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg"
            >
              {loading ? "Registering..." : "Save Asset"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// =========================================================================
// 4. NEW MAINTENANCE JOB MODAL
// =========================================================================
export function NewMaintenanceJobModal({
  isOpen,
  onClose,
  assets = [],
  projects = [],
  tickets = [],
}: ModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const form = e.currentTarget;
    const formData = new FormData(form);

    const res = await createIctMaintenanceJob(formData);
    setLoading(false);
    if (!res.success) {
      setError(res.message || "Failed to schedule maintenance job.");
    } else {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-2xl w-full shadow-2xl overflow-hidden my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-lg">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white">Schedule ICT Maintenance / Work Order</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">የአይሲቲ መሣሪያዎች ጥገና እና ቁጥጥር ትዕዛዝ</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mx-6 mt-4 p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-lg flex items-center gap-2 text-red-600 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
              Work Order Title *
            </label>
            <input
              name="title"
              required
              placeholder="e.g. Server Room Blower Dust Cleaning / CCTV Camera 4 Repair"
              className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Maintenance Type *
              </label>
              <select
                name="type"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                {ICT_MAINTENANCE_TYPES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label} ({t.amharic})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Frequency (For PM)
              </label>
              <select
                name="frequency"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="AD_HOC">Ad-Hoc / Single Job</option>
                <option value="MONTHLY">Monthly PM</option>
                <option value="QUARTERLY">Quarterly PM</option>
                <option value="YEARLY">Annual Overhaul</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Priority
              </label>
              <select
                name="priority"
                defaultValue="MEDIUM"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                {ICT_TICKET_PRIORITIES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Target ICT Asset
              </label>
              <select
                name="assetId"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="">General Facility / Multiple Assets</option>
                {assets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.assetCode} - {a.name} ({a.currentLocation || "HQ"})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Linked Helpdesk Ticket
              </label>
              <select
                name="ticketId"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="">None / Scheduled Routine</option>
                {tickets.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.ticketNumber} - {t.title.substring(0, 35)}...
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Assigned Technician Name
              </label>
              <input
                name="assignedTechnicianName"
                placeholder="e.g. Dawit Mengistu (Senior IT Admin)"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Scheduled Execution Date
              </label>
              <input
                type="date"
                name="scheduledDate"
                defaultValue={new Date().toISOString().split("T")[0]}
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
              Scope of Maintenance & Checklist Details
            </label>
            <textarea
              name="description"
              rows={3}
              placeholder="Outline steps to take, parts that may be required, safety precautions, and backup measures..."
              className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-sm font-medium text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-50 rounded-lg"
            >
              {loading ? "Scheduling..." : "Create Work Order"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// =========================================================================
// 5. COMPLETE MAINTENANCE JOB MODAL
// =========================================================================
export function CompleteMaintenanceModal({
  isOpen,
  onClose,
  job,
}: {
  isOpen: boolean;
  onClose: () => void;
  job: any;
}) {
  const [loading, setLoading] = useState(false);
  const [findings, setFindings] = useState("");
  const [actionsTaken, setActionsTaken] = useState("");
  const [downtimeHours, setDowntimeHours] = useState(1);
  const [laborCost, setLaborCost] = useState(500);
  const [partsCost, setPartsCost] = useState(0);
  const [newCondition, setNewCondition] = useState("GOOD");

  if (!isOpen || !job) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!findings || !actionsTaken) {
      alert("Please provide both findings and actions taken.");
      return;
    }
    setLoading(true);
    await completeIctMaintenanceJob(
      job.id,
      findings,
      actionsTaken,
      downtimeHours,
      laborCost,
      partsCost,
      newCondition
    );
    setLoading(false);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-xl w-full shadow-2xl overflow-hidden my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300">
                {job.jobNumber}
              </span>
              <span className="text-xs text-slate-500">{job.type}</span>
            </div>
            <h3 className="font-semibold text-slate-900 dark:text-white mt-1">Complete Maintenance Job Card</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
              Fault Findings / Observed Condition *
            </label>
            <textarea
              required
              rows={2}
              value={findings}
              onChange={(e) => setFindings(e.target.value)}
              placeholder="What faults or root issues were uncovered during maintenance?"
              className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
              Corrective Actions & Maintenance Carried Out *
            </label>
            <textarea
              required
              rows={3}
              value={actionsTaken}
              onChange={(e) => setActionsTaken(e.target.value)}
              placeholder="Cleaning done, firmware updated, components replaced, configuration restored, test results..."
              className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Downtime (Hours)
              </label>
              <input
                type="number"
                step="0.1"
                value={downtimeHours}
                onChange={(e) => setDowntimeHours(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Labor Cost (ETB)
              </label>
              <input
                type="number"
                step="0.01"
                value={laborCost}
                onChange={(e) => setLaborCost(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Spare Parts Cost (ETB)
              </label>
              <input
                type="number"
                step="0.01"
                value={partsCost}
                onChange={(e) => setPartsCost(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {job.assetId && (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Resulting Asset Working Condition
              </label>
              <select
                value={newCondition}
                onChange={(e) => setNewCondition(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                {ICT_ASSET_CONDITIONS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label} ({c.amharic})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg"
            >
              {loading ? "Completing..." : "Complete & Close Job"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// =========================================================================
// 6. RECEIVE STOCK (GRN) MODAL
// =========================================================================
export function ReceiveStockModal({
  isOpen,
  onClose,
  items = [],
}: ModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const form = e.currentTarget;
    const formData = new FormData(form);

    const res = await receiveIctStock(formData);
    setLoading(false);
    if (!res.success) {
      setError(res.message || "Failed to receive stock.");
    } else {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-lg w-full shadow-2xl overflow-hidden my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-lg">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white">Receive ICT Materials (GRN)</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">የአይሲቲ መለዋወጫና አላቂ ዕቃዎች ገቢ ማድረጊያ</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mx-6 mt-4 p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-lg flex items-center gap-2 text-red-600 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
              Select ICT Catalog Item *
            </label>
            <select
              name="itemId"
              required
              className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            >
              <option value="">Choose item...</option>
              {items.map((it) => (
                <option key={it.id} value={it.id}>
                  [{it.itemCode}] {it.name} (Stock: {it.quantityOnHand} {it.unit})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Quantity Received *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.1"
                name="quantity"
                required
                placeholder="0"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Unit Cost (ETB)
              </label>
              <input
                type="number"
                step="0.01"
                name="unitCost"
                placeholder="0.00"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Supplier Name
              </label>
              <input
                name="supplierName"
                placeholder="e.g. Radix Technologies / Addis IT"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Vendor Invoice / Delivery No.
              </label>
              <input
                name="invoiceNumber"
                placeholder="e.g. INV-9941"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
              Remarks & Condition on Arrival
            </label>
            <input
              name="remarks"
              placeholder="e.g. Sealed brand new original packaging, verified against PO"
              className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg"
            >
              {loading ? "Receiving..." : "Receive Stock"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// =========================================================================
// 7. ISSUE STOCK (SIV) MODAL
// =========================================================================
export function IssueStockModal({
  isOpen,
  onClose,
  items = [],
  projects = [],
  tickets = [],
  maintenanceJobs = [],
}: ModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const form = e.currentTarget;
    const formData = new FormData(form);

    const res = await issueIctStock(formData);
    setLoading(false);
    if (!res.success) {
      setError(res.message || "Failed to issue stock.");
    } else {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-lg w-full shadow-2xl overflow-hidden my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-lg">
              <ArrowRightLeft className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white">Issue ICT Materials (SIV)</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">የአይሲቲ ዕቃዎችና መለዋወጫ ወጪ ማድረጊያ</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mx-6 mt-4 p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-lg flex items-center gap-2 text-red-600 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
              Select Item to Issue *
            </label>
            <select
              name="itemId"
              required
              className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            >
              <option value="">Choose item...</option>
              {items.map((it) => (
                <option key={it.id} value={it.id}>
                  [{it.itemCode}] {it.name} - Available: {it.quantityOnHand} {it.unit}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Quantity to Issue *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.1"
                name="quantity"
                required
                placeholder="1"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Issued To (Technician / Staff) *
              </label>
              <input
                name="issuedTo"
                required
                placeholder="Full Name"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Department
              </label>
              <input
                name="department"
                placeholder="e.g. ICT / Engineering"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Project Site (Optional)
              </label>
              <select
                name="projectId"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="">Head Office</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    [{p.code}] {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Link Maintenance Job Card
              </label>
              <select
                name="maintenanceJobId"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="">None / Standalone Issue</option>
                {maintenanceJobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.jobNumber} - {j.title.substring(0, 25)}...
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Link Helpdesk Ticket
              </label>
              <select
                name="ticketId"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="">None / Routine Issue</option>
                {tickets.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.ticketNumber} - {t.title.substring(0, 25)}...
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
              Purpose & Utilization Justification
            </label>
            <input
              name="purpose"
              placeholder="e.g. Replacing burnt PSU on finance desktop / cabling new camp office"
              className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg"
            >
              {loading ? "Issuing..." : "Confirm Issue (SIV)"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// =========================================================================
// 8. NEW INSTALLATION WORK ORDER MODAL
// =========================================================================
export function NewInstallationModal({
  isOpen,
  onClose,
  projects = [],
}: ModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const form = e.currentTarget;
    const formData = new FormData(form);

    const res = await createIctInstallation(formData);
    setLoading(false);
    if (!res.success) {
      setError(res.message || "Failed to create installation order.");
    } else {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-2xl w-full shadow-2xl overflow-hidden my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-lg">
              <Wifi className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white">New ICT Infrastructure Installation Work Order</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">የአይሲቲ መሰረተ ልማት ዝርጋታና ተከላ ትዕዛዝ</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mx-6 mt-4 p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-lg flex items-center gap-2 text-red-600 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
              Installation Title / Project Name *
            </label>
            <input
              name="title"
              required
              placeholder="e.g. Modjo Camp Perimeter CCTV System & Wi-Fi LAN Setup"
              className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Installation Type *
              </label>
              <select
                name="type"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                {ICT_INSTALLATION_TYPES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label} ({t.amharic})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Project Site
              </label>
              <select
                name="projectId"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="">Head Office / HQ Facility</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    [{p.code}] {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Specific Location / Building
              </label>
              <input
                name="location"
                placeholder="e.g. Bole Camp Main Gate & Engineering Trailer"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Lead Network / CCTV Technician
              </label>
              <input
                name="leadTechnician"
                placeholder="e.g. Dawit Mengistu & Ermias Bekele"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
              Materials, Cables & Equipment Required
            </label>
            <textarea
              name="materialsSummary"
              rows={2}
              placeholder="e.g. 6x Hikvision 2MP IP Bullet Cameras, 1x NVR, 2x CAT6 Cable Rolls (610m), 2x PoE Switches, 12x Faceplates"
              className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
              Scope of Work & Technical Procedures
            </label>
            <textarea
              name="scopeOfWork"
              rows={3}
              placeholder="Detail cable routing, trunking, conduit installation, mounting heights, IP address scheme, and testing criteria..."
              className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg"
            >
              {loading ? "Creating..." : "Create Work Order"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// =========================================================================
// 9. COMPLETE INSTALLATION MODAL
// =========================================================================
export function CompleteInstallationModal({
  isOpen,
  onClose,
  installation,
}: {
  isOpen: boolean;
  onClose: () => void;
  installation: any;
}) {
  const [loading, setLoading] = useState(false);
  const [commissioningNotes, setCommissioningNotes] = useState("");
  const [signOffBy, setSignOffBy] = useState("");

  if (!isOpen || !installation) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!commissioningNotes || !signOffBy) {
      alert("Please provide commissioning notes and the name of the sign-off authority.");
      return;
    }
    setLoading(true);
    await completeIctInstallation(installation.id, commissioningNotes, signOffBy);
    setLoading(false);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-lg w-full shadow-2xl overflow-hidden my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
          <div>
            <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
              {installation.installationNumber}
            </span>
            <h3 className="font-semibold text-slate-900 dark:text-white mt-1">Commission & Sign-off Installation</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
              Commissioning & Acceptance Test Notes *
            </label>
            <textarea
              required
              rows={4}
              value={commissioningNotes}
              onChange={(e) => setCommissioningNotes(e.target.value)}
              placeholder="e.g. All 8 cameras tested online with full HD recording. Speedtest verified 45Mbps at camp trailers. Patch panel labeled and certified."
              className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
              Accepted & Signed Off By (Project / Resident Manager) *
            </label>
            <input
              required
              value={signOffBy}
              onChange={(e) => setSignOffBy(e.target.value)}
              placeholder="e.g. Eng. Hailemariam Tesfaye (Resident Project Manager)"
              className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg"
            >
              {loading ? "Commissioning..." : "Finalize Handover"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// =========================================================================
// 10. PRINT ICT EXECUTIVE REPORT MODAL (OFFICIAL ETHIOPIAN ENTERPRISE TEMPLATE)
// =========================================================================
export function PrintIctReportModal({
  isOpen,
  onClose,
  reportType,
  companyNameEn: propNameEn,
  companyNameAm: propNameAm,
  tickets = [],
  assets = [],
  maintenanceJobs = [],
  inventoryItems = [],
  installations = [],
  stockIssues = [],
}: {
  isOpen: boolean;
  onClose: () => void;
  reportType: string;
  companyNameEn?: string;
  companyNameAm?: string;
  tickets?: any[];
  assets?: any[];
  maintenanceJobs?: any[];
  inventoryItems?: any[];
  installations?: any[];
  stockIssues?: any[];
}) {
  const settings = useCompanySettings();
  const companyNameEn = propNameEn && propNameEn !== "GENERAL CONTRACTOR & ENGINEERING ENTERPRISE" ? propNameEn : settings.companyNameEn;
  const companyNameAm = propNameAm && propNameAm !== "ጠቅላይ ተቋራጭና ኢንጂነሪንግ ኢንተርፕራይዝ" ? propNameAm : settings.companyNameAm;
  if (!isOpen) return null;

  const todayGc = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

  // Technician performance aggregation
  const technicianMap: { [key: string]: { name: string; jobsCount: number; ticketsCount: number; totalCost: number; totalDowntime: number } } = {};
  maintenanceJobs.forEach((j) => {
    const tech = j.assignedTechnicianName || "Unassigned";
    if (!technicianMap[tech]) {
      technicianMap[tech] = { name: tech, jobsCount: 0, ticketsCount: 0, totalCost: 0, totalDowntime: 0 };
    }
    technicianMap[tech].jobsCount++;
    technicianMap[tech].totalCost += Number(j.totalCost || 0);
    technicianMap[tech].totalDowntime += Number(j.downtimeHours || 0);
  });
  tickets.forEach((t) => {
    const tech = t.assignedToName || "Unassigned";
    if (!technicianMap[tech]) {
      technicianMap[tech] = { name: tech, jobsCount: 0, ticketsCount: 0, totalCost: 0, totalDowntime: 0 };
    }
    technicianMap[tech].ticketsCount++;
  });
  const technicianStats = Object.values(technicianMap);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-4xl w-full shadow-2xl overflow-hidden my-6">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800">
          <div className="flex items-center gap-2">
            <Printer className="w-5 h-5 text-sky-600" />
            <span className="font-semibold text-slate-900 dark:text-white">
              Official ICT Management Report Print Preview
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => window.print()}
              className="px-4 py-1.5 text-xs font-semibold bg-sky-600 hover:bg-sky-700 text-white rounded-lg flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              Print / Save PDF
            </button>
            <button onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1 rounded-lg">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Paper Document */}
        <div className="p-8 bg-white text-slate-900 text-xs font-sans max-h-[80vh] overflow-y-auto print:max-h-none print:p-0">
          {/* Official Enterprise Header */}
          <div className="border-b-2 border-slate-900 pb-4 mb-4 text-center">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 uppercase">{companyNameEn}</h1>
            <h2 className="text-sm font-semibold text-slate-700 mt-0.5">{companyNameAm}</h2>
            <div className="flex items-center justify-center gap-4 text-[11px] text-slate-600 mt-1">
              <span>★ {settings.grade} ★</span>
              <span>•</span>
              <span>ICT & TECHNICAL SERVICES DIRECTORATE</span>
              <span>•</span>
              <span>{settings.address}</span>
            </div>
            <div className="mt-3 inline-block px-4 py-1 bg-slate-100 border border-slate-300 font-bold uppercase tracking-wider text-xs">
              {reportType === "ASSETS" && "1. OFFICIAL ICT ASSET REGISTER & VALUATION SUMMARY"}
              {reportType === "HELPDESK" && "2. ICT HELPDESK TICKETS & SERVICE LEVEL AGREEMENT (SLA) REPORT"}
              {reportType === "MAINTENANCE" && "3. PREVENTIVE & CORRECTIVE IT MAINTENANCE LOG"}
              {reportType === "INVENTORY" && "4. ICT MATERIALS, CONSUMABLES & SPARE PARTS STOCK STATUS"}
              {reportType === "CONSUMPTION" && "5. MATERIAL CONSUMPTION & SIV REPLACEMENT AUDIT REPORT"}
              {reportType === "TECHNICIAN" && "6. TECHNICIAN PERFORMANCE & TASK COMPLETION REPORT"}
              {reportType === "DOWNTIME" && "7. EQUIPMENT DOWNTIME & RELIABILITY AUDIT REPORT"}
              {reportType === "INSTALLATIONS" && "8. PROJECT SITE ICT INFRASTRUCTURE & SURVEILLANCE REPORT"}
            </div>
            <div className="flex justify-between text-[10px] text-slate-500 mt-2 px-2">
              <span>Doc No: AGA-ICT-REP-01</span>
              <span>Date: {todayGc}</span>
              <span>Status: CONFIDENTIAL & VERIFIED</span>
            </div>
          </div>

          {/* Report 1: Assets */}
          {reportType === "ASSETS" && (
            <div className="space-y-4">
              <table className="w-full border-collapse border border-slate-300 text-[11px]">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-300 text-left font-semibold">
                    <th className="border border-slate-300 p-1.5">Asset Code</th>
                    <th className="border border-slate-300 p-1.5">Equipment Name</th>
                    <th className="border border-slate-300 p-1.5">Category</th>
                    <th className="border border-slate-300 p-1.5">Serial No.</th>
                    <th className="border border-slate-300 p-1.5">Location</th>
                    <th className="border border-slate-300 p-1.5">Condition</th>
                    <th className="border border-slate-300 p-1.5 text-right">Cost (ETB)</th>
                  </tr>
                </thead>
                <tbody>
                  {assets.map((a) => (
                    <tr key={a.id} className="border-b border-slate-200">
                      <td className="border border-slate-300 p-1.5 font-mono font-medium">{a.assetCode}</td>
                      <td className="border border-slate-300 p-1.5 font-semibold">{a.name}</td>
                      <td className="border border-slate-300 p-1.5">{a.category}</td>
                      <td className="border border-slate-300 p-1.5 font-mono">{a.serialNumber || "-"}</td>
                      <td className="border border-slate-300 p-1.5">{a.currentLocation || "Head Office"}</td>
                      <td className="border border-slate-300 p-1.5 font-medium">{a.condition}</td>
                      <td className="border border-slate-300 p-1.5 text-right font-mono">
                        {Number(a.purchaseCost || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Report 2: Helpdesk */}
          {reportType === "HELPDESK" && (
            <div className="space-y-4">
              <table className="w-full border-collapse border border-slate-300 text-[11px]">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-300 text-left font-semibold">
                    <th className="border border-slate-300 p-1.5">Ticket #</th>
                    <th className="border border-slate-300 p-1.5">Subject & Category</th>
                    <th className="border border-slate-300 p-1.5">Requester</th>
                    <th className="border border-slate-300 p-1.5">Assigned To</th>
                    <th className="border border-slate-300 p-1.5">Priority</th>
                    <th className="border border-slate-300 p-1.5">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {tickets.map((t) => (
                    <tr key={t.id} className="border-b border-slate-200">
                      <td className="border border-slate-300 p-1.5 font-mono font-medium">{t.ticketNumber}</td>
                      <td className="border border-slate-300 p-1.5">
                        <div className="font-semibold">{t.title}</div>
                        <div className="text-[10px] text-slate-500">{t.category}</div>
                      </td>
                      <td className="border border-slate-300 p-1.5">{t.requesterName}</td>
                      <td className="border border-slate-300 p-1.5">{t.assignedToName || "Unassigned"}</td>
                      <td className="border border-slate-300 p-1.5 font-semibold">{t.priority}</td>
                      <td className="border border-slate-300 p-1.5 font-medium">{t.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Report 3: Maintenance */}
          {reportType === "MAINTENANCE" && (
            <div className="space-y-4">
              <table className="w-full border-collapse border border-slate-300 text-[11px]">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-300 text-left font-semibold">
                    <th className="border border-slate-300 p-1.5">Job Card #</th>
                    <th className="border border-slate-300 p-1.5">Job Title & Type</th>
                    <th className="border border-slate-300 p-1.5">Technician</th>
                    <th className="border border-slate-300 p-1.5">Status</th>
                    <th className="border border-slate-300 p-1.5 text-right">Downtime (h)</th>
                    <th className="border border-slate-300 p-1.5 text-right">Total Cost (ETB)</th>
                  </tr>
                </thead>
                <tbody>
                  {maintenanceJobs.map((j) => (
                    <tr key={j.id} className="border-b border-slate-200">
                      <td className="border border-slate-300 p-1.5 font-mono font-medium">{j.jobNumber}</td>
                      <td className="border border-slate-300 p-1.5">
                        <div className="font-semibold">{j.title}</div>
                        <div className="text-[10px] text-slate-500">{j.type}</div>
                      </td>
                      <td className="border border-slate-300 p-1.5">{j.assignedTechnicianName || "N/A"}</td>
                      <td className="border border-slate-300 p-1.5 font-medium">{j.status}</td>
                      <td className="border border-slate-300 p-1.5 text-right font-mono">{Number(j.downtimeHours || 0)}</td>
                      <td className="border border-slate-300 p-1.5 text-right font-mono">
                        {Number(j.totalCost || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Report 4: Inventory */}
          {reportType === "INVENTORY" && (
            <div className="space-y-4">
              <table className="w-full border-collapse border border-slate-300 text-[11px]">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-300 text-left font-semibold">
                    <th className="border border-slate-300 p-1.5">Item Code</th>
                    <th className="border border-slate-300 p-1.5">Material Description</th>
                    <th className="border border-slate-300 p-1.5">Category</th>
                    <th className="border border-slate-300 p-1.5 text-right">On-Hand Qty</th>
                    <th className="border border-slate-300 p-1.5 text-right">Min Level</th>
                    <th className="border border-slate-300 p-1.5 text-right">Unit Cost (ETB)</th>
                    <th className="border border-slate-300 p-1.5 text-right">Stock Valuation</th>
                  </tr>
                </thead>
                <tbody>
                  {inventoryItems.map((it) => {
                    const qty = Number(it.quantityOnHand || 0);
                    const cost = Number(it.unitCost || 0);
                    const totalVal = qty * cost;
                    const isLow = qty <= Number(it.minStockLevel || 0);
                    return (
                      <tr key={it.id} className={`border-b border-slate-200 ${isLow ? "bg-red-50/50" : ""}`}>
                        <td className="border border-slate-300 p-1.5 font-mono font-medium">{it.itemCode}</td>
                        <td className="border border-slate-300 p-1.5">
                          <div className="font-semibold">{it.name}</div>
                          <div className="text-[10px] text-slate-500">{it.compatibleWith}</div>
                        </td>
                        <td className="border border-slate-300 p-1.5">{it.category}</td>
                        <td className="border border-slate-300 p-1.5 text-right font-mono font-bold">
                          {qty} {it.unit}
                        </td>
                        <td className="border border-slate-300 p-1.5 text-right font-mono">
                          {Number(it.minStockLevel)} {it.unit}
                        </td>
                        <td className="border border-slate-300 p-1.5 text-right font-mono">
                          {cost.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="border border-slate-300 p-1.5 text-right font-mono font-semibold">
                          {totalVal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Report 5: Consumption (SIV Issues) */}
          {reportType === "CONSUMPTION" && (
            <div className="space-y-4">
              <table className="w-full border-collapse border border-slate-300 text-[11px]">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-300 text-left font-semibold">
                    <th className="border border-slate-300 p-1.5">SIV Number</th>
                    <th className="border border-slate-300 p-1.5">Material Description</th>
                    <th className="border border-slate-300 p-1.5 text-right">Issued Qty</th>
                    <th className="border border-slate-300 p-1.5 text-right">Unit Cost</th>
                    <th className="border border-slate-300 p-1.5 text-right">Total Cost (ETB)</th>
                    <th className="border border-slate-300 p-1.5">Issued To / Dept</th>
                    <th className="border border-slate-300 p-1.5">Purpose</th>
                  </tr>
                </thead>
                <tbody>
                  {stockIssues.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-4 text-center text-slate-400">
                        No material issue vouchers recorded yet.
                      </td>
                    </tr>
                  ) : (
                    stockIssues.map((siv) => (
                      <tr key={siv.id} className="border-b border-slate-200">
                        <td className="border border-slate-300 p-1.5 font-mono font-medium">{siv.sivNumber}</td>
                        <td className="border border-slate-300 p-1.5 font-semibold">
                          {siv.item?.name || "ICT Material"}
                        </td>
                        <td className="border border-slate-300 p-1.5 text-right font-mono">
                          {Number(siv.quantity)} {siv.item?.unit || "PCS"}
                        </td>
                        <td className="border border-slate-300 p-1.5 text-right font-mono">
                          {Number(siv.unitCost).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="border border-slate-300 p-1.5 text-right font-mono font-bold">
                          {Number(siv.totalCost).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="border border-slate-300 p-1.5">
                          <div>{siv.issuedTo}</div>
                          <div className="text-[10px] text-slate-500">{siv.department || "-"}</div>
                        </td>
                        <td className="border border-slate-300 p-1.5 text-slate-600">{siv.purpose || "-"}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Report 6: Technician Performance */}
          {reportType === "TECHNICIAN" && (
            <div className="space-y-4">
              <table className="w-full border-collapse border border-slate-300 text-[11px]">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-300 text-left font-semibold">
                    <th className="border border-slate-300 p-1.5">Technician / Administrator</th>
                    <th className="border border-slate-300 p-1.5 text-center">Assigned Tickets</th>
                    <th className="border border-slate-300 p-1.5 text-center">Maintenance Jobs</th>
                    <th className="border border-slate-300 p-1.5 text-right">Downtime Handled (h)</th>
                    <th className="border border-slate-300 p-1.5 text-right">Work Done Value (ETB)</th>
                    <th className="border border-slate-300 p-1.5 text-center">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {technicianStats.map((t, idx) => (
                    <tr key={idx} className="border-b border-slate-200">
                      <td className="border border-slate-300 p-1.5 font-semibold">{t.name}</td>
                      <td className="border border-slate-300 p-1.5 text-center font-mono font-bold">{t.ticketsCount}</td>
                      <td className="border border-slate-300 p-1.5 text-center font-mono font-bold">{t.jobsCount}</td>
                      <td className="border border-slate-300 p-1.5 text-right font-mono">{t.totalDowntime.toFixed(1)}</td>
                      <td className="border border-slate-300 p-1.5 text-right font-mono font-semibold">
                        {t.totalCost.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="border border-slate-300 p-1.5 text-center">
                        <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-100 text-emerald-800 font-semibold">
                          Active
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Report 7: Equipment Downtime */}
          {reportType === "DOWNTIME" && (
            <div className="space-y-4">
              <table className="w-full border-collapse border border-slate-300 text-[11px]">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-300 text-left font-semibold">
                    <th className="border border-slate-300 p-1.5">Asset Code</th>
                    <th className="border border-slate-300 p-1.5">Equipment Name</th>
                    <th className="border border-slate-300 p-1.5">Category</th>
                    <th className="border border-slate-300 p-1.5">Location</th>
                    <th className="border border-slate-300 p-1.5">Current Condition</th>
                    <th className="border border-slate-300 p-1.5 text-right">Logged Downtime</th>
                    <th className="border border-slate-300 p-1.5 text-center">Reliability Tier</th>
                  </tr>
                </thead>
                <tbody>
                  {assets.map((a) => {
                    const jobsForAsset = maintenanceJobs.filter((j) => j.assetId === a.id);
                    const dt = jobsForAsset.reduce((s, j) => s + Number(j.downtimeHours || 0), 0);
                    const tier = dt === 0 ? "Tier 1 (100% Up)" : dt < 5 ? "Tier 2 (98% Up)" : "Tier 3 (Under Watch)";
                    return (
                      <tr key={a.id} className="border-b border-slate-200">
                        <td className="border border-slate-300 p-1.5 font-mono font-medium">{a.assetCode}</td>
                        <td className="border border-slate-300 p-1.5 font-semibold">{a.name}</td>
                        <td className="border border-slate-300 p-1.5">{a.category}</td>
                        <td className="border border-slate-300 p-1.5">{a.currentLocation || "Head Office"}</td>
                        <td className="border border-slate-300 p-1.5 font-medium">{a.condition}</td>
                        <td className="border border-slate-300 p-1.5 text-right font-mono font-bold">{dt.toFixed(1)} hrs</td>
                        <td className="border border-slate-300 p-1.5 text-center font-medium">{tier}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Report 8: Site Infrastructure & Installations */}
          {reportType === "INSTALLATIONS" && (
            <div className="space-y-4">
              <table className="w-full border-collapse border border-slate-300 text-[11px]">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-300 text-left font-semibold">
                    <th className="border border-slate-300 p-1.5">Work Order #</th>
                    <th className="border border-slate-300 p-1.5">Project / Site Camp</th>
                    <th className="border border-slate-300 p-1.5">Infrastructure Scope</th>
                    <th className="border border-slate-300 p-1.5">Lead Technician</th>
                    <th className="border border-slate-300 p-1.5">Status</th>
                    <th className="border border-slate-300 p-1.5">Handover Sign-off</th>
                  </tr>
                </thead>
                <tbody>
                  {installations.map((ins) => (
                    <tr key={ins.id} className="border-b border-slate-200">
                      <td className="border border-slate-300 p-1.5 font-mono font-medium">{ins.installationNumber}</td>
                      <td className="border border-slate-300 p-1.5 font-semibold">
                        <div>{ins.title}</div>
                        <div className="text-[10px] text-slate-500">{ins.location || "Site Camp"}</div>
                      </td>
                      <td className="border border-slate-300 p-1.5 text-slate-600">
                        {ins.materialsSummary || ins.type}
                      </td>
                      <td className="border border-slate-300 p-1.5">{ins.leadTechnician || "ICT Team"}</td>
                      <td className="border border-slate-300 p-1.5 font-medium">{ins.status}</td>
                      <td className="border border-slate-300 p-1.5 font-semibold text-emerald-700">
                        {ins.signOffBy || "Pending Commissioning"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 3-Column Ethiopian Engineering Sign-off Matrix */}
          <div className="grid grid-cols-3 gap-6 pt-12 mt-8 border-t border-slate-300 text-center">
            <div className="space-y-4">
              <p className="text-[11px] font-semibold text-slate-800 uppercase">Prepared By (አዘጋጅ):</p>
              <div className="h-10 border-b border-dashed border-slate-400"></div>
              <p className="text-[10px] text-slate-600">ICT Support Officer / Technician</p>
              <p className="text-[10px] text-slate-500">Date: ________________________</p>
            </div>

            <div className="space-y-4">
              <p className="text-[11px] font-semibold text-slate-800 uppercase">Verified By (አረጋጋጭ):</p>
              <div className="h-10 border-b border-dashed border-slate-400"></div>
              <p className="text-[10px] text-slate-600">ICT Manager / Systems Administrator</p>
              <p className="text-[10px] text-slate-500">Date: ________________________</p>
            </div>

            <div className="space-y-4">
              <p className="text-[11px] font-semibold text-slate-800 uppercase">Approved By (አጽዳቂ):</p>
              <div className="h-10 border-b border-dashed border-slate-400"></div>
              <p className="text-[10px] text-slate-600">Director of Operations / General Manager</p>
              <p className="text-[10px] text-slate-500">Date: ________________________</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

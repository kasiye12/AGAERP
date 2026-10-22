"use client";

import { useState, useTransition } from "react";
import {
  createBidProposal,
  updateBidStatus,
  toggleBidMilestone,
  updateBidProposal,
  deleteBidProposal,
} from "./actions";
import {
  Plus,
  ShieldCheck,
  FileSignature,
  MapPin,
  Trophy,
  XCircle,
  Clock,
  Send,
  Edit2,
  AlertCircle,
  Building,
  Check,
  Eye,
  Trash2,
} from "lucide-react";

export function DraftBidModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const res = await createBidProposal(formData);

    setLoading(false);
    if (res.success) {
      setIsOpen(false);
    } else {
      setError(res.message || "Failed to create bid proposal");
    }
  }

  const defaultDate = new Date(Date.now() + 21 * 86400000).toISOString().split("T")[0];

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-sm font-semibold text-sm transition"
      >
        <Plus className="w-4 h-4" />
        Draft New Bid
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-xl w-full p-6 text-gray-900 dark:text-white max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-slate-800 mb-5">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 border border-blue-200 dark:border-blue-800">
                  <FileSignature className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">Draft Tender & Bid Proposal</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Register technical & financial proposal (PPPA / FIDIC)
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
                  Tender / Project Name *
                </label>
                <input
                  type="text"
                  name="projectName"
                  required
                  placeholder="e.g. Addis Ababa Corridor Development - Megenagna Terminal Phase 2"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Client Organization *
                  </label>
                  <input
                    type="text"
                    name="clientName"
                    required
                    list="clients-list"
                    placeholder="e.g. Ethiopian Roads Administration"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                  <datalist id="clients-list">
                    <option value="Ethiopian Roads Administration (ERA)" />
                    <option value="Addis Ababa City Roads Authority (AACRA)" />
                    <option value="Oromia Roads Authority (ORA)" />
                    <option value="Industrial Parks Development Corporation (IPDC)" />
                    <option value="Addis Ababa Mega Projects Construction Office" />
                    <option value="Ethiopian Construction Works Corporation (ECWC)" />
                    <option value="Ministry of Urban and Infrastructure" />
                  </datalist>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Bid Reference Code
                  </label>
                  <input
                    type="text"
                    name="bidCode"
                    placeholder="Auto-generated if blank (e.g. BID-2026-002)"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    BOQ Financial Offer (ETB)
                  </label>
                  <input
                    type="number"
                    name="boqAmount"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Submission Deadline *
                  </label>
                  <input
                    type="date"
                    name="submissionDate"
                    required
                    defaultValue={defaultDate}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                  Initial Status
                </label>
                <select
                  name="status"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                  <option value="PREPARATION">PREPARATION (Envelopes Being Assembled)</option>
                  <option value="SUBMITTED">SUBMITTED (Delivered to Employer Tender Box)</option>
                  <option value="WON">WON (Contract Awarded)</option>
                  <option value="LOST">LOST (Disqualified or Lower Evaluated Bidder)</option>
                </select>
              </div>

              <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/70 border border-gray-200 dark:border-slate-700 space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
                  Tender Compliance Checklist
                </div>

                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    name="bankGuarantee"
                    className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-gray-300"
                  />
                  <div className="text-xs">
                    <span className="font-semibold text-gray-900 dark:text-white">
                      Bid Bond / Bank Guarantee (CPO)
                    </span>
                    <p className="text-gray-500 dark:text-gray-400">
                      Unconditional Bank Guarantee secured from commercial bank
                    </p>
                  </div>
                </label>

                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    name="siteVisitDone"
                    className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-gray-300"
                  />
                  <div className="text-xs">
                    <span className="font-semibold text-gray-900 dark:text-white">
                      Pre-Tender Mandatory Site Visit
                    </span>
                    <p className="text-gray-500 dark:text-gray-400">
                      Site inspection certificate signed by Client Resident Engineer
                    </p>
                  </div>
                </label>

                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    name="technicalPass"
                    className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-gray-300"
                  />
                  <div className="text-xs">
                    <span className="font-semibold text-gray-900 dark:text-white">
                      Technical Proposal Qualified (≥ 70%)
                    </span>
                    <p className="text-gray-500 dark:text-gray-400">
                      Evaluated equipment, personnel, work method, and ISO certificates
                    </p>
                  </div>
                </label>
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
                  {loading ? "Registering..." : "Create Bid Proposal"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function EditBidModal({
  bid,
  variant = "icon",
}: {
  bid: {
    id: string;
    bidCode: string;
    projectName: string;
    clientName: string;
    submissionDate: any;
    status: string;
    boqAmount: any;
    bankGuarantee: boolean;
    technicalPass: boolean;
    siteVisitDone: boolean;
  };
  variant?: "button" | "icon";
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const res = await updateBidProposal(formData);

    setLoading(false);
    if (res.success) {
      setIsOpen(false);
    } else {
      setError(res.message || "Failed to update bid");
    }
  }

  const dateStr = new Date(bid.submissionDate).toISOString().split("T")[0];

  return (
    <>
      {variant === "button" ? (
        <button
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-gray-700 dark:text-gray-300 bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-lg transition-colors"
        >
          <Edit2 className="w-3.5 h-3.5 text-blue-500" />
          Edit
        </button>
      ) : (
        <button
          onClick={() => setIsOpen(true)}
          className="p-1.5 text-gray-500 hover:text-blue-600 dark:text-gray-400 dark:hover:text-blue-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition"
          title="Edit Bid & Details"
        >
          <Edit2 className="w-4 h-4" />
        </button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-xl w-full p-6 text-gray-900 dark:text-white max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-slate-800 mb-5">
              <div>
                <h3 className="text-lg font-bold">Update Tender Proposal</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {bid.bidCode} • {bid.projectName}
                </p>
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
              <input type="hidden" name="bidId" value={bid.id} />

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                  Tender / Project Name *
                </label>
                <input
                  type="text"
                  name="projectName"
                  required
                  defaultValue={bid.projectName}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Client Organization *
                  </label>
                  <input
                    type="text"
                    name="clientName"
                    required
                    defaultValue={bid.clientName}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    BOQ Amount (ETB)
                  </label>
                  <input
                    type="number"
                    name="boqAmount"
                    step="0.01"
                    min="0"
                    defaultValue={bid.boqAmount ? Number(bid.boqAmount) : ""}
                    placeholder="0.00"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Submission Deadline *
                  </label>
                  <input
                    type="date"
                    name="submissionDate"
                    required
                    defaultValue={dateStr}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Tender Lifecycle Status
                  </label>
                  <select
                    name="status"
                    defaultValue={bid.status}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  >
                    <option value="PREPARATION">PREPARATION</option>
                    <option value="SUBMITTED">SUBMITTED</option>
                    <option value="WON">WON</option>
                    <option value="LOST">LOST</option>
                  </select>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/70 border border-gray-200 dark:border-slate-700 space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
                  Compliance Milestones
                </div>

                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    name="bankGuarantee"
                    defaultChecked={bid.bankGuarantee}
                    className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-gray-300"
                  />
                  <div className="text-xs font-semibold text-gray-900 dark:text-white">
                    Unconditional Bank Guarantee / CPO Bond
                  </div>
                </label>

                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    name="siteVisitDone"
                    defaultChecked={bid.siteVisitDone}
                    className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-gray-300"
                  />
                  <div className="text-xs font-semibold text-gray-900 dark:text-white">
                    Pre-Bid Site Visit Attended & Certified
                  </div>
                </label>

                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    name="technicalPass"
                    defaultChecked={bid.technicalPass}
                    className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-gray-300"
                  />
                  <div className="text-xs font-semibold text-gray-900 dark:text-white">
                    Technical Proposal Qualification Passed (≥ 70%)
                  </div>
                </label>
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
                  {loading ? "Updating..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function QuickStatusButton({ bidId, currentStatus }: { bidId: string; currentStatus: string }) {
  const [loading, setLoading] = useState(false);

  async function handleStatus(newStatus: string) {
    setLoading(true);
    const fd = new FormData();
    fd.append("bidId", bidId);
    fd.append("status", newStatus);
    await updateBidStatus(fd);
    setLoading(false);
  }

  if (currentStatus === "PREPARATION") {
    return (
      <button
        onClick={() => handleStatus("SUBMITTED")}
        disabled={loading}
        title="Submit Tender Envelopes to Client"
        className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-[11px] font-bold shadow-xs transition flex items-center gap-1 disabled:opacity-50"
      >
        <Send className="w-3 h-3" />
        Submit
      </button>
    );
  }

  if (currentStatus === "SUBMITTED") {
    return (
      <div className="flex items-center gap-1.5">
        <button
          onClick={() => handleStatus("WON")}
          disabled={loading}
          title="Mark Tender Won & Awarded"
          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-bold shadow-xs transition flex items-center gap-1 disabled:opacity-50"
        >
          <Trophy className="w-3 h-3" />
          Award Won
        </button>
        <button
          onClick={() => handleStatus("LOST")}
          disabled={loading}
          title="Mark Tender Lost"
          className="px-2 py-1 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800 hover:bg-rose-100 rounded text-[11px] font-bold transition disabled:opacity-50"
        >
          Lost
        </button>
      </div>
    );
  }

  return null;
}

export function MilestoneToggle({
  bidId,
  field,
  value,
  label,
}: {
  bidId: string;
  field: "bankGuarantee" | "technicalPass" | "siteVisitDone";
  value: boolean;
  label: string;
}) {
  const [loading, setLoading] = useState(false);

  async function handleToggle() {
    setLoading(true);
    const fd = new FormData();
    fd.append("bidId", bidId);
    fd.append("field", field);
    fd.append("value", String(!value));
    await toggleBidMilestone(fd);
    setLoading(false);
  }

  return (
    <button
      onClick={handleToggle}
      disabled={loading}
      title={`Click to toggle ${label}`}
      className={`flex h-6 w-6 items-center justify-center rounded-full transition ${
        value
          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400 ring-1 ring-emerald-300 dark:ring-emerald-700"
          : "bg-gray-100 text-gray-400 dark:bg-slate-800 dark:text-gray-500 hover:bg-gray-200"
      } disabled:opacity-50`}
    >
      {field === "bankGuarantee" && <ShieldCheck className="w-3.5 h-3.5" />}
      {field === "technicalPass" && <FileSignature className="w-3.5 h-3.5" />}
      {field === "siteVisitDone" && <MapPin className="w-3.5 h-3.5" />}
    </button>
  );
}

export function DeleteBidButton({
  bidId,
  bidCode,
  status,
  variant = "icon",
}: {
  bidId: string;
  bidCode: string;
  status: string;
  variant?: "button" | "icon";
}) {
  const [isPending, startTransition] = useTransition();
  const isWon = status === "WON" || status === "AWARDED";

  const handleDelete = () => {
    if (isWon) {
      alert(`Cannot delete tender bid ${bidCode}: Bid is marked as WON / AWARDED.`);
      return;
    }
    if (confirm(`Are you sure you want to permanently delete Tender Bid ${bidCode}? This action cannot be undone.`)) {
      startTransition(async () => {
        const res = await deleteBidProposal(bidId);
        if (!res.success) {
          alert(res.message || "Failed to delete bid proposal.");
        }
      });
    }
  };

  if (variant === "button") {
    return (
      <button
        onClick={handleDelete}
        disabled={isPending || isWon}
        className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors ${
          isWon
            ? "text-gray-400 bg-gray-100 dark:bg-slate-800/40 cursor-not-allowed"
            : "text-red-700 dark:text-red-400 bg-red-50 hover:bg-red-100 dark:bg-red-950/40 dark:hover:bg-red-900/60"
        }`}
        title={isWon ? "Cannot delete won tender" : `Delete Tender Bid ${bidCode}`}
      >
        <Trash2 className="w-3.5 h-3.5" />
        {isPending ? "Deleting..." : "Delete"}
      </button>
    );
  }

  return (
    <button
      onClick={handleDelete}
      disabled={isPending || isWon}
      className={`p-1.5 rounded-lg transition-colors ${
        isWon
          ? "text-gray-300 dark:text-slate-700 cursor-not-allowed"
          : "text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
      }`}
      title={isWon ? "Cannot delete won tender" : `Delete Tender Bid ${bidCode}`}
    >
      <Trash2 className="w-4 h-4" />
    </button>
  );
}

export function ViewBidModal({
  bid,
  variant = "icon",
}: {
  bid: any;
  variant?: "button" | "icon";
}) {
  const [isOpen, setIsOpen] = useState(false);

  const boq = Number(bid.boqAmount) || 0;
  const deadline = new Date(bid.submissionDate);
  const now = new Date();
  const daysDiff = Math.ceil((deadline.getTime() - now.getTime()) / (1000 * 3600 * 24));
  const isUpcoming = daysDiff >= 0;
  // Estimated 2% CPO Bid Security requirement per PPPA
  const estCpoAmount = boq * 0.02;

  return (
    <>
      {variant === "button" ? (
        <button
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/30 dark:hover:bg-blue-900/50 rounded-lg transition-colors"
        >
          <Eye className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
          View 360°
        </button>
      ) : (
        <button
          onClick={() => setIsOpen(true)}
          className="p-1.5 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
          title="View Tender Proposal Dossier"
        >
          <Eye className="w-4 h-4" />
        </button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150 max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800 sticky top-0 bg-white dark:bg-slate-900 z-10">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 bg-blue-50 dark:bg-blue-950/40 rounded-xl text-blue-600 border border-blue-200 dark:border-blue-800">
                  <FileSignature className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                      {bid.projectName}
                    </h3>
                    <span className="font-mono text-xs font-bold text-blue-700 dark:text-blue-400 bg-blue-100 dark:bg-blue-950/60 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-900">
                      {bid.bidCode}
                    </span>
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                        bid.status === "WON"
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                          : bid.status === "LOST"
                          ? "bg-rose-100 text-rose-800 dark:bg-rose-950/50 dark:text-rose-300"
                          : bid.status === "SUBMITTED"
                          ? "bg-blue-100 text-blue-800 dark:bg-blue-950/50 dark:text-blue-300"
                          : "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                      }`}
                    >
                      {bid.status}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    Procuring Client: <strong className="text-gray-700 dark:text-gray-300">{bid.clientName}</strong>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-500 dark:hover:text-gray-300 p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            {/* 3 Hero KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 my-5">
              <div className="p-3.5 bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/40 rounded-xl">
                <span className="text-[10px] font-semibold uppercase text-blue-600 dark:text-blue-400 block tracking-wider">
                  BOQ Financial Offer
                </span>
                <span className="text-lg font-mono font-bold text-blue-900 dark:text-blue-200 mt-1 block">
                  {boq > 0
                    ? `${boq.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB`
                    : "Under Prep"}
                </span>
                <span className="text-[10px] text-gray-400 mt-0.5 block">
                  {boq > 0 ? `${(boq / 1e6).toFixed(2)}M ETB Subtotal` : "Commercial Price Pending"}
                </span>
              </div>

              <div className="p-3.5 bg-purple-50/50 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900/40 rounded-xl">
                <span className="text-[10px] font-semibold uppercase text-purple-600 dark:text-purple-400 block tracking-wider">
                  Estimated CPO Bond (2%)
                </span>
                <span className="text-lg font-mono font-bold text-purple-900 dark:text-purple-200 mt-1 block">
                  {estCpoAmount > 0
                    ? `${estCpoAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB`
                    : "Pending BOQ"}
                </span>
                <span className="text-[10px] text-gray-400 mt-0.5 block">
                  PPPA Directive Sec. 16.3
                </span>
              </div>

              <div className="p-3.5 bg-amber-50/50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/40 rounded-xl">
                <span className="text-[10px] font-semibold uppercase text-amber-600 dark:text-amber-400 block tracking-wider">
                  Submission Deadline
                </span>
                <span className="text-sm font-semibold text-gray-900 dark:text-white mt-1 block">
                  {deadline.toLocaleDateString(undefined, {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })}
                </span>
                <span className="text-[10px] mt-0.5 block font-semibold">
                  {bid.status === "WON" || bid.status === "LOST" ? (
                    <span className="text-gray-400">Tender Closed</span>
                  ) : isUpcoming ? (
                    <span className="text-amber-600">{daysDiff} days remaining</span>
                  ) : (
                    <span className="text-rose-600">Deadline elapsed</span>
                  )}
                </span>
              </div>
            </div>

            {/* Compliance Milestones & Evaluation Breakdown */}
            <div className="space-y-4 text-xs">
              <div className="p-4 bg-gray-50 dark:bg-slate-800/60 rounded-xl border border-gray-200 dark:border-slate-800">
                <h4 className="font-bold text-gray-900 dark:text-white uppercase text-[11px] tracking-wider mb-3 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-500" />
                  Mandatory Compliance Milestones
                </h4>
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-gray-100 dark:border-slate-800">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold ${
                          bid.bankGuarantee
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400"
                            : "bg-gray-100 text-gray-400 dark:bg-slate-800 dark:text-gray-500"
                        }`}
                      >
                        {bid.bankGuarantee ? "✓" : "✕"}
                      </div>
                      <div>
                        <span className="font-semibold text-gray-900 dark:text-white block">
                          Unconditional Bank Guarantee / CPO Bond
                        </span>
                        <span className="text-[11px] text-gray-500 dark:text-gray-400">
                          Primary commercial security to accompany financial envelope
                        </span>
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        bid.bankGuarantee
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                          : "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                      }`}
                    >
                      {bid.bankGuarantee ? "SECURED" : "PENDING CPO"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-gray-100 dark:border-slate-800">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold ${
                          bid.siteVisitDone
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400"
                            : "bg-gray-100 text-gray-400 dark:bg-slate-800 dark:text-gray-500"
                        }`}
                      >
                        {bid.siteVisitDone ? "✓" : "✕"}
                      </div>
                      <div>
                        <span className="font-semibold text-gray-900 dark:text-white block">
                          Pre-Bid Site Visit & Clarification Meeting
                        </span>
                        <span className="text-[11px] text-gray-500 dark:text-gray-400">
                          Mandatory physical site inspection certified by Client Engineer
                        </span>
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        bid.siteVisitDone
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                          : "bg-gray-100 text-gray-600 dark:bg-slate-800 dark:text-gray-400"
                      }`}
                    >
                      {bid.siteVisitDone ? "CERTIFIED" : "NOT ATTENDED"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-gray-100 dark:border-slate-800">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold ${
                          bid.technicalPass
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400"
                            : "bg-gray-100 text-gray-400 dark:bg-slate-800 dark:text-gray-500"
                        }`}
                      >
                        {bid.technicalPass ? "✓" : "✕"}
                      </div>
                      <div>
                        <span className="font-semibold text-gray-900 dark:text-white block">
                          Technical Envelope Qualification (≥ 70% threshold)
                        </span>
                        <span className="text-[11px] text-gray-500 dark:text-gray-400">
                          Personnel qualifications, plant availability & past project performance
                        </span>
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        bid.technicalPass
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                          : "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                      }`}
                    >
                      {bid.technicalPass ? "QUALIFIED" : "UNDER EVALUATION"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Tender Details */}
              <div className="p-4 bg-gray-50 dark:bg-slate-800/60 rounded-xl border border-gray-200 dark:border-slate-800">
                <h4 className="font-bold text-gray-900 dark:text-white uppercase text-[11px] tracking-wider mb-3 flex items-center gap-2">
                  <Building className="w-4 h-4 text-blue-500" />
                  Tender Registry Particulars
                </h4>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-gray-400 block">Tender Reference Code</span>
                    <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">{bid.bidCode}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 block">Client / Procuring Entity</span>
                    <span className="font-semibold text-gray-800 dark:text-gray-200">{bid.clientName}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 block">Tender Submission Deadline</span>
                    <span className="font-semibold text-gray-800 dark:text-gray-200">
                      {deadline.toLocaleDateString(undefined, {
                        weekday: "short",
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 block">Registration Timestamp</span>
                    <span className="font-semibold text-gray-800 dark:text-gray-200">
                      {bid.createdAt ? new Date(bid.createdAt).toLocaleDateString() : "Active Record"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="mt-6 pt-4 border-t border-gray-100 dark:border-slate-800 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-5 py-2 text-xs font-semibold rounded-lg bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 transition-colors"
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

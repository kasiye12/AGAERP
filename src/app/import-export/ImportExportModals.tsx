"use client";

import { useState, useTransition } from "react";
import {
  Globe,
  Ship,
  Plus,
  X,
  Loader2,
  Calendar,
  DollarSign,
  MapPin,
  CheckCircle2,
  Clock,
  Building,
  Anchor,
  FileCheck,
  Settings,
  Eye,
  Trash2,
  Printer,
  AlertCircle,
} from "lucide-react";
import {
  openLetterOfCredit,
  updateLCStatus,
  deleteLetterOfCredit,
  createShipment,
  updateShipmentStatus,
  deleteShipment,
} from "./actions";
import { IsoDocumentHeader } from "@/components/common/IsoDocumentHeader";
import { IsoDocumentFooter } from "@/components/common/IsoDocumentFooter";

interface LCOption {
  id: string;
  lcNumber: string;
  bankName: string;
  currency: string;
  amount: number;
}

export function OpenLCModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const res = await openLetterOfCredit(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        alert(res.message || "Failed to open Letter of Credit.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-xs font-semibold text-xs tracking-wide transition-all"
      >
        <Plus className="w-4 h-4" />
        Open Letter of Credit (LC)
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-lg w-full p-6 relative animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600">
                  <Globe className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Open Commercial Letter of Credit (IE-LC)
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    National Bank of Ethiopia (NBE) & Commercial Banking Allocation
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  LC Reference Number *
                </label>
                <input
                  type="text"
                  name="lcNumber"
                  required
                  placeholder="e.g. LC-CBE-2026-105"
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white uppercase font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Issuing Commercial Bank *
                </label>
                <select
                  name="bankName"
                  required
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-medium"
                >
                  <option value="Commercial Bank of Ethiopia (CBE)">Commercial Bank of Ethiopia (CBE)</option>
                  <option value="Awash Bank S.C.">Awash Bank S.C.</option>
                  <option value="Dashen Bank S.C.">Dashen Bank S.C.</option>
                  <option value="Bank of Abyssinia">Bank of Abyssinia</option>
                  <option value="Nib International Bank">Nib International Bank</option>
                  <option value="Cooperative Bank of Oromia">Cooperative Bank of Oromia</option>
                  <option value="Hibret Bank S.C.">Hibret Bank S.C.</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Credit Amount *
                  </label>
                  <input
                    type="number"
                    name="amount"
                    required
                    min="1"
                    step="0.01"
                    placeholder="e.g. 1500000.00"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Currency *
                  </label>
                  <select
                    name="currency"
                    defaultValue="USD"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-bold"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="CNY">CNY (¥)</option>
                    <option value="GBP">GBP (£)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Opening Spot FX Rate (ETB / FCY)
                  </label>
                  <input
                    type="number"
                    step="0.0001"
                    name="exchangeRate"
                    defaultValue="135.50"
                    placeholder="e.g. 135.50"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Bank Cash Margin %
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    name="marginPercentage"
                    defaultValue="30.0"
                    placeholder="e.g. 30%"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Foreign Exporter / Manufacturer
                  </label>
                  <input
                    type="text"
                    name="supplierName"
                    placeholder="e.g. Sany Heavy Industry Co. Ltd"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    NBE Import Permit No
                  </label>
                  <input
                    type="text"
                    name="nbePermitNo"
                    placeholder="e.g. NBE-IMP-2026-0881"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white uppercase font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Issue Date *
                  </label>
                  <input
                    type="date"
                    name="issueDate"
                    required
                    defaultValue={new Date().toISOString().slice(0, 10)}
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Expiry Date *
                  </label>
                  <input
                    type="date"
                    name="expiryDate"
                    required
                    defaultValue={new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)}
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 font-medium rounded-xl border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 font-medium rounded-xl bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Open Credit (LC)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function NewShipmentModal({ lcs }: { lcs: LCOption[] }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const res = await createShipment(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        alert(res.message || "Failed to register shipment.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 px-3 py-2 bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-800 text-gray-700 dark:text-gray-300 rounded-xl font-medium text-xs shadow-xs transition-colors"
      >
        <Ship className="w-4 h-4 text-blue-600" />
        + New Consignment Shipment
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-lg w-full p-6 relative animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600">
                  <Ship className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Register Import Consignment Shipment
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Bill of Lading / Air Waybill Multi-Modal Transit
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Linked Letter of Credit (LC)
                </label>
                <select
                  name="lcId"
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-medium"
                >
                  <option value="NONE">-- Direct TT / Cash Against Documents (CAD) --</option>
                  {lcs.map((lc) => (
                    <option key={lc.id} value={lc.id}>
                      {lc.lcNumber} • {lc.bankName} ({lc.amount.toLocaleString()} {lc.currency})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Bill of Lading / Tracking Number *
                </label>
                <input
                  type="text"
                  name="trackingNumber"
                  required
                  placeholder="e.g. BL-MSCU-982149 / AWB-ET-4819"
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white uppercase font-mono"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Port of Origin *
                  </label>
                  <input
                    type="text"
                    name="origin"
                    required
                    placeholder="e.g. Shanghai Port, China"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Discharge Port / Destination *
                  </label>
                  <input
                    type="text"
                    name="destination"
                    required
                    placeholder="e.g. Djibouti Port / Mojo Dry Port"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Estimated Arrival Date (ETA)
                  </label>
                  <input
                    type="date"
                    name="eta"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Current Milestone Status *
                  </label>
                  <select
                    name="status"
                    defaultValue="IN_TRANSIT"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-medium"
                  >
                    <option value="PREPARATION">PREPARATION (Port Loading / Factory Dispatch)</option>
                    <option value="IN_TRANSIT">IN TRANSIT (High Seas Ocean Vessel)</option>
                    <option value="CUSTOMS">CUSTOMS (Djibouti / Mojo Dry Port Clearance)</option>
                    <option value="DELIVERED">DELIVERED (Received at Project Site / Depot)</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 font-medium rounded-xl border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 font-medium rounded-xl bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Register Shipment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function UpdateShipmentModal({
  shipmentId,
  trackingNumber,
  currentStatus,
  currentEta,
}: {
  shipmentId: string;
  trackingNumber: string;
  currentStatus: string;
  currentEta?: string | null;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const res = await updateShipmentStatus(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        alert(res.message || "Failed to update shipment status.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
      >
        <Anchor className="w-3.5 h-3.5" />
        Milestone
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-md w-full p-6 relative animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800">
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  <Anchor className="w-4 h-4 text-blue-600" />
                  Update Transit Milestone
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                  B/L: {trackingNumber}
                </p>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 mt-4 text-xs">
              <input type="hidden" name="shipmentId" value={shipmentId} />

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Logistics Milestone Status *
                </label>
                <select
                  name="status"
                  defaultValue={currentStatus}
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-medium"
                >
                  <option value="PREPARATION">PREPARATION (Port Loading / Factory Dispatch)</option>
                  <option value="IN_TRANSIT">IN TRANSIT (High Seas Ocean Vessel)</option>
                  <option value="CUSTOMS">CUSTOMS (Djibouti / Mojo Dry Port Clearance)</option>
                  <option value="DELIVERED">DELIVERED (Received at Project Site / Depot)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Updated Arrival ETA
                </label>
                <input
                  type="date"
                  name="eta"
                  defaultValue={currentEta ? new Date(currentEta).toISOString().slice(0, 10) : ""}
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 font-medium rounded-xl border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 font-medium rounded-xl bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Save Milestone
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function UpdateLCModal({
  lcId,
  lcNumber,
  currentStatus,
}: {
  lcId: string;
  lcNumber: string;
  currentStatus: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const res = await updateLCStatus(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        alert(res.message || "Failed to update LC status.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1 text-xs font-semibold text-gray-600 dark:text-gray-400 hover:text-blue-600"
      >
        <Settings className="w-3 h-3" />
        Status
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-sm w-full p-6 relative animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                LC State ({lcNumber})
              </h3>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 mt-4 text-xs">
              <input type="hidden" name="lcId" value={lcId} />

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Banking Settlement Status *
                </label>
                <select
                  name="status"
                  defaultValue={currentStatus}
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-medium"
                >
                  <option value="OPEN">OPEN (Active FX Allocation)</option>
                  <option value="NEGOTIATED">NEGOTIATED (Documents Presented & Accepted)</option>
                  <option value="CLOSED">CLOSED (Settled & Liquidated)</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-1.5 font-medium rounded-xl border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-1.5 font-medium rounded-xl bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function ViewLCModal({
  lc,
}: {
  lc: any;
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-gray-500 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition"
        title="View LC Dossier"
      >
        <Eye className="w-3.5 h-3.5" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-2xl w-full p-6 text-gray-900 dark:text-white max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800 mb-4 print:hidden">
              <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
                OF/AGA/IMP/001 • LETTER OF CREDIT DOSSIER
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 text-xs font-semibold hover:bg-gray-200 dark:hover:bg-slate-700"
                >
                  <Printer className="w-3.5 h-3.5" /> Print
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 font-bold px-2 py-1"
                >
                  ✕
                </button>
              </div>
            </div>

            <IsoDocumentHeader
              documentNo="OF/AGA/IMP/001"
              titleEnglish="DOCUMENTARY LETTER OF CREDIT (LC) RECORD"
              titleAmharic="የመረጃ ደብዳቤ (ኤልሲ) እና የባንክ ክፍያ ፈቃድ መዝገብ"
              department="Import, Export & Logistics Dept."
              issueNo="01"
              pageNo="Page 1 of 1"
            />

            <div className="mt-5 space-y-4 text-xs">
              <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/50 border border-gray-200 dark:border-slate-700 space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
                      {lc.lcNumber}
                    </span>
                    <h4 className="text-base font-bold text-gray-900 dark:text-white mt-0.5">
                      {lc.bankName}
                    </h4>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                      lc.status === "OPEN"
                        ? "bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300"
                        : lc.status === "NEGOTIATED"
                        ? "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300"
                        : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300"
                    }`}
                  >
                    {lc.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-gray-200 dark:border-slate-700">
                  <div>
                    <span className="text-gray-500 block text-[11px]">LC Authorized Facility Amount:</span>
                    <span className="font-mono font-bold text-base text-gray-900 dark:text-white">
                      {Number(lc.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })} {lc.currency}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 block text-[11px]">Consignments Associated:</span>
                    <span className="font-semibold text-gray-800 dark:text-gray-200">
                      {lc.shipments ? lc.shipments.length : 0} Active Shipment(s)
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 block text-[11px]">Issuance Date:</span>
                    <span className="font-semibold text-gray-800 dark:text-gray-200">
                      {new Date(lc.issueDate).toLocaleDateString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 block text-[11px]">Expiry / Negotiation Date:</span>
                    <span className="font-semibold text-gray-800 dark:text-gray-200">
                      {new Date(lc.expiryDate).toLocaleDateString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 block text-[11px]">Opening Spot FX Rate:</span>
                    <span className="font-mono font-bold text-blue-700 dark:text-blue-400">
                      {Number(lc.exchangeRate || 135.5).toFixed(4)} ETB / {lc.currency}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 block text-[11px]">CBE Cash Margin Deposited:</span>
                    <span className="font-mono font-bold text-purple-700 dark:text-purple-400">
                      ETB {Number(lc.marginAmountEtb || (Number(lc.amount) * Number(lc.exchangeRate || 135.5) * 0.3)).toLocaleString(undefined, { minimumFractionDigits: 2 })} ({lc.marginPercentage || 30}%)
                    </span>
                  </div>
                  {lc.supplierName && (
                    <div>
                      <span className="text-gray-500 block text-[11px]">Foreign Exporter:</span>
                      <span className="font-semibold text-gray-800 dark:text-gray-200">
                        {lc.supplierName}
                      </span>
                    </div>
                  )}
                  {lc.nbePermitNo && (
                    <div>
                      <span className="text-gray-500 block text-[11px]">NBE Import Permit No:</span>
                      <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                        {lc.nbePermitNo}
                      </span>
                    </div>
                  )}
                  {lc.settlementRate && (
                    <div>
                      <span className="text-gray-500 block text-[11px]">Final Settlement Rate:</span>
                      <span className="font-mono font-bold text-black dark:text-white">
                        {Number(lc.settlementRate).toFixed(4)} ETB
                      </span>
                    </div>
                  )}
                  {lc.realizedForexDeltaEtb !== null && lc.realizedForexDeltaEtb !== undefined && (
                    <div>
                      <span className="text-gray-500 block text-[11px]">Realized Forex Variance (IAS 21):</span>
                      <span className={`font-mono font-bold ${Number(lc.realizedForexDeltaEtb) >= 0 ? "text-red-700 dark:text-red-400" : "text-emerald-700 dark:text-emerald-400"}`}>
                        {Number(lc.realizedForexDeltaEtb) >= 0 ? "+" : ""}{Number(lc.realizedForexDeltaEtb).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="p-3 bg-blue-50 dark:bg-blue-950/30 rounded-xl border border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-300 text-[11px]">
                <strong>National Bank of Ethiopia (NBE) Foreign Exchange Directive:</strong> Foreign exchange allocations and Letter of Credit approvals are subject to NBE FX directive transparency standards and Mojo/Kality multimodal transport protocols.
              </div>
            </div>

            <div className="mt-6">
              <IsoDocumentFooter formRef="OF/AGA/IMP/001" />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function DeleteLCButton({
  lcId,
  lcNumber,
}: {
  lcId: string;
  lcNumber: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    startTransition(async () => {
      await deleteLetterOfCredit(lcId);
      setIsOpen(false);
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-gray-400 hover:text-red-600 dark:hover:text-red-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition"
        title="Delete Letter of Credit"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-sm w-full p-6 text-gray-900 dark:text-white">
            <div className="flex items-center gap-3 mb-4 text-red-600 dark:text-red-400">
              <AlertCircle className="w-6 h-6" />
              <h3 className="text-base font-bold text-gray-900 dark:text-white">Delete Letter of Credit</h3>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-6">
              Are you sure you want to delete Letter of Credit <strong>{lcNumber}</strong>? Any linked shipments will be unlinked.
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                disabled={isPending}
                className="px-4 py-2 text-xs font-semibold text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl transition"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={isPending}
                className="px-4 py-2 text-xs font-bold bg-red-600 hover:bg-red-700 text-white rounded-xl shadow transition disabled:opacity-50"
              >
                {isPending ? "Deleting..." : "Delete LC"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function ViewShipmentModal({
  shipment,
}: {
  shipment: {
    id: string;
    trackingNumber: string;
    origin: string;
    destination: string;
    eta: string | null;
    status: string;
    lcNumber?: string | null;
    lcBank?: string | null;
  };
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-gray-500 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition"
        title="View Consignment Dossier"
      >
        <Eye className="w-3.5 h-3.5" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-2xl w-full p-6 text-gray-900 dark:text-white max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800 mb-4 print:hidden">
              <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
                OF/AGA/IMP/002 • SHIPMENT CONSIGNMENT DOSSIER
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 text-xs font-semibold hover:bg-gray-200 dark:hover:bg-slate-700"
                >
                  <Printer className="w-3.5 h-3.5" /> Print
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 font-bold px-2 py-1"
                >
                  ✕
                </button>
              </div>
            </div>

            <IsoDocumentHeader
              documentNo="OF/AGA/IMP/002"
              titleEnglish="COMMERCIAL SHIPMENT & CUSTOMS CLEARANCE DOSSIER"
              titleAmharic="የእቃ ጭነት ማጓጓዣ እና የጉምሩክ ክሊራንስ መዝገብ"
              department="Import, Export & Logistics Dept."
              issueNo="01"
              pageNo="Page 1 of 1"
            />

            <div className="mt-5 space-y-4 text-xs">
              <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/50 border border-gray-200 dark:border-slate-700 space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
                      TRACKING: {shipment.trackingNumber}
                    </span>
                    <h4 className="text-base font-bold text-gray-900 dark:text-white mt-0.5">
                      {shipment.origin} ➔ {shipment.destination}
                    </h4>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                      shipment.status === "DELIVERED"
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300"
                        : shipment.status === "CUSTOMS"
                        ? "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300"
                        : "bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300"
                    }`}
                  >
                    {shipment.status.replace(/_/g, " ")}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-gray-200 dark:border-slate-700">
                  <div>
                    <span className="text-gray-500 block text-[11px]">Letter of Credit (LC):</span>
                    <span className="font-semibold text-gray-800 dark:text-gray-200">
                      {shipment.lcNumber ? `${shipment.lcNumber} (${shipment.lcBank || "Commercial Bank"})` : "Direct / Open Account"}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 block text-[11px]">Estimated Arrival (ETA):</span>
                    <span className="font-semibold text-gray-800 dark:text-gray-200">
                      {shipment.eta ? new Date(shipment.eta).toLocaleDateString() : "Pending Carrier Schedule"}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 block text-[11px]">Origin Port:</span>
                    <span className="font-semibold text-gray-800 dark:text-gray-200">{shipment.origin}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block text-[11px]">Destination Dry Port / Site:</span>
                    <span className="font-semibold text-gray-800 dark:text-gray-200">{shipment.destination}</span>
                  </div>
                </div>
              </div>

              <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-xl border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-[11px]">
                <strong>Ethiopian Customs Commission (ECC) Protocol:</strong> Multimodal cargo clearing through Mojo Dry Port or Modjo Customs Terminal requires authenticated Bill of Lading, Certificate of Origin, and Commercial Invoice.
              </div>
            </div>

            <div className="mt-6">
              <IsoDocumentFooter formRef="OF/AGA/IMP/002" />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function DeleteShipmentButton({
  shipmentId,
  trackingNumber,
}: {
  shipmentId: string;
  trackingNumber: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    startTransition(async () => {
      await deleteShipment(shipmentId);
      setIsOpen(false);
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-gray-400 hover:text-red-600 dark:hover:text-red-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition"
        title="Delete Shipment"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-sm w-full p-6 text-gray-900 dark:text-white">
            <div className="flex items-center gap-3 mb-4 text-red-600 dark:text-red-400">
              <AlertCircle className="w-6 h-6" />
              <h3 className="text-base font-bold text-gray-900 dark:text-white">Delete Shipment</h3>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-6">
              Are you sure you want to delete shipment <strong>{trackingNumber}</strong>?
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                disabled={isPending}
                className="px-4 py-2 text-xs font-semibold text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl transition"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={isPending}
                className="px-4 py-2 text-xs font-bold bg-red-600 hover:bg-red-700 text-white rounded-xl shadow transition disabled:opacity-50"
              >
                {isPending ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

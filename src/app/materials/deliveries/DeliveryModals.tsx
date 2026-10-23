"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Eye,
  Edit3,
  Trash2,
  X,
  Truck,
  AlertTriangle,
  Package,
  Calendar,
  Building,
  CheckCircle2,
  ShieldCheck,
  FileText,
} from "lucide-react";
import { updateDeliveryLog, deleteDeliveryLog } from "./actions";
import { formatDeterministicDate } from "@/lib/dateUtils";

export interface DeliveryItem {
  id: string;
  docNo?: string;
  projectName?: string;
  category: string;
  itemDescription: string;
  unit: string;
  quantity: number | any;
  issueVoucherNo?: string | null;
  receiptVoucherNo?: string | null;
  deliveryDate?: string | Date | null;
  deliveryDateStr?: string | null;
  fromSource?: string | null;
  plateNo?: string | null;
  damagedQty?: number | any | null;
  shortageQty?: number | any | null;
  remarks?: string | null;
  isDigitalVoucher?: boolean;
  digitalSignatureHash?: string | null;
  authorizationTier?: string | null;
}

export function ViewDeliveryModal({ delivery }: { delivery: DeliveryItem }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-lg transition-colors cursor-pointer"
        title="View Delivery Details"
      >
        <Eye className="w-3.5 h-3.5" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-start pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600">
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-gray-900 dark:text-white font-mono">
                      {delivery.receiptVoucherNo || "DELIVERY NOTE"}
                    </h3>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300">
                      {delivery.category}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 font-mono">
                    {delivery.docNo || "OF/TNT/SUP/033"} • {delivery.deliveryDateStr || (delivery.deliveryDate ? formatDeterministicDate(delivery.deliveryDate) : "Recorded")}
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

            <div className="py-4 space-y-3 text-xs">
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60 space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-500">Material Commodity:</span>
                  <span className="font-bold text-gray-900 dark:text-white text-right">
                    {delivery.itemDescription}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Quantity Delivered:</span>
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    {Number(delivery.quantity).toLocaleString()} {delivery.unit}
                  </span>
                </div>
                {(Number(delivery.damagedQty) > 0 || Number(delivery.shortageQty) > 0) && (
                  <div className="flex justify-between border-t border-slate-200 dark:border-slate-700 pt-1.5 text-rose-600">
                    <span>Defects / Shortage:</span>
                    <span className="font-mono font-bold">
                      {Number(delivery.damagedQty) > 0 ? `Damaged: ${delivery.damagedQty} ` : ""}
                      {Number(delivery.shortageQty) > 0 ? `Shortage: ${delivery.shortageQty}` : ""}
                    </span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="p-3 rounded-xl border border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/40">
                  <span className="text-[10px] text-gray-400 uppercase font-semibold block">Origin Source</span>
                  <span className="font-semibold text-gray-900 dark:text-white mt-0.5 block truncate">
                    {delivery.fromSource || "Central Store"}
                  </span>
                </div>
                <div className="p-3 rounded-xl border border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/40">
                  <span className="text-[10px] text-gray-400 uppercase font-semibold block">Dispatch Plate #</span>
                  <span className="font-mono font-bold text-gray-900 dark:text-white mt-0.5 block truncate">
                    {delivery.plateNo || "N/A"}
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-xl border border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/40">
                <span className="text-[10px] text-gray-400 uppercase font-semibold block">Destination Project</span>
                <span className="font-semibold text-gray-900 dark:text-white mt-0.5 block">
                  {delivery.projectName || "General Pool"}
                </span>
              </div>

              {delivery.remarks && (
                <div className="p-3 rounded-xl border border-gray-100 dark:border-slate-800">
                  <span className="text-[10px] text-gray-400 uppercase font-semibold block mb-1">Remarks & Details</span>
                  <p className="text-gray-700 dark:text-gray-300 leading-relaxed">{delivery.remarks}</p>
                </div>
              )}

              {delivery.digitalSignatureHash && (
                <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-[11px] text-emerald-800 dark:text-emerald-300 flex items-center justify-between">
                  <span className="font-semibold flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    Cryptographic Digital Verification:
                  </span>
                  <span className="font-mono font-bold">{delivery.digitalSignatureHash}</span>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-3 border-t border-gray-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-4 py-1.5 text-xs font-semibold rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 cursor-pointer"
              >
                Close Dossier
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function EditDeliveryModal({ delivery }: { delivery: DeliveryItem }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const [itemDescription, setItemDescription] = useState(delivery.itemDescription);
  const [category, setCategory] = useState(delivery.category);
  const [unit, setUnit] = useState(delivery.unit);
  const [quantity, setQuantity] = useState<number | string>(Number(delivery.quantity));
  const [fromSource, setFromSource] = useState(delivery.fromSource || "");
  const [plateNo, setPlateNo] = useState(delivery.plateNo || "");
  const [damagedQty, setDamagedQty] = useState<number | string>(Number(delivery.damagedQty) || 0);
  const [shortageQty, setShortageQty] = useState<number | string>(Number(delivery.shortageQty) || 0);
  const [remarks, setRemarks] = useState(delivery.remarks || "");
  const [authorizationTier, setAuthorizationTier] = useState(delivery.authorizationTier || "VERIFIED");

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const formData = new FormData();
    formData.append("id", delivery.id);
    formData.append("itemDescription", itemDescription);
    formData.append("category", category);
    formData.append("unit", unit);
    formData.append("quantity", String(quantity));
    if (fromSource) formData.append("fromSource", fromSource);
    if (plateNo) formData.append("plateNo", plateNo);
    formData.append("damagedQty", String(damagedQty));
    formData.append("shortageQty", String(shortageQty));
    if (remarks) formData.append("remarks", remarks);
    formData.append("authorizationTier", authorizationTier);

    startTransition(async () => {
      const res = await updateDeliveryLog(formData);
      if (res.success) {
        setIsOpen(false);
        router.refresh();
      } else {
        setError(res.message || "Failed to update delivery log.");
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-lg transition-colors cursor-pointer"
        title="Edit Delivery Log"
      >
        <Edit3 className="w-3.5 h-3.5" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-start pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Edit Delivery Record
                  </h3>
                  <p className="text-xs text-gray-500 font-mono">
                    Ref: {delivery.receiptVoucherNo || delivery.id.slice(0, 8)}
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

            {error && (
              <div className="my-3 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700 dark:text-rose-300 text-xs">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="py-3 space-y-3 text-xs">
              <div>
                <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Item Description *
                </label>
                <input
                  type="text"
                  required
                  value={itemDescription}
                  onChange={(e) => setItemDescription(e.target.value)}
                  className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white font-medium"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white"
                  >
                    <option value="GENERAL">GENERAL</option>
                    <option value="CEMENT">CEMENT</option>
                    <option value="REBAR">REBAR</option>
                    <option value="FUEL">FUEL</option>
                    <option value="ELECTRICAL">ELECTRICAL</option>
                    <option value="SANITARY">SANITARY</option>
                    <option value="FIXED_ASSET">FIXED_ASSET</option>
                    <option value="USED_MATERIAL">USED_MATERIAL</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Quantity *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="w-full text-xs font-mono rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Unit *
                  </label>
                  <input
                    type="text"
                    required
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Origin Source
                  </label>
                  <input
                    type="text"
                    value={fromSource}
                    onChange={(e) => setFromSource(e.target.value)}
                    placeholder="e.g. Head Office / Supplier"
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Dispatch Plate #
                  </label>
                  <input
                    type="text"
                    value={plateNo}
                    onChange={(e) => setPlateNo(e.target.value)}
                    placeholder="e.g. 3-45812 AA"
                    className="w-full text-xs font-mono rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Damaged Quantity
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={damagedQty}
                    onChange={(e) => setDamagedQty(e.target.value)}
                    className="w-full text-xs font-mono rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Shortage Quantity
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={shortageQty}
                    onChange={(e) => setShortageQty(e.target.value)}
                    className="w-full text-xs font-mono rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Authorization Tier
                </label>
                <select
                  value={authorizationTier}
                  onChange={(e) => setAuthorizationTier(e.target.value)}
                  className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white"
                >
                  <option value="PREPARED">PREPARED</option>
                  <option value="CHECKED">CHECKED</option>
                  <option value="APPROVED">APPROVED</option>
                  <option value="VERIFIED">VERIFIED (Cryptographically Sealed)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Remarks / Notes
                </label>
                <textarea
                  rows={2}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-1.5 text-xs font-medium rounded-xl border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-1.5 text-xs font-semibold rounded-xl bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 cursor-pointer"
                >
                  {isPending ? "Saving..." : "Save Delivery"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function DeleteDeliveryButton({
  deliveryId,
  receiptVoucherNo,
  itemDescription,
  quantity,
  unit,
}: {
  deliveryId: string;
  receiptVoucherNo?: string | null;
  itemDescription: string;
  quantity: number;
  unit: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleDelete = () => {
    setError(null);
    startTransition(async () => {
      const res = await deleteDeliveryLog(deliveryId);
      if (res.success) {
        setIsOpen(false);
        router.refresh();
      } else {
        setError(res.message || "Failed to delete delivery record.");
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
        title="Delete Delivery Record"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3 pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  Delete Delivery Record
                </h3>
                <p className="text-xs text-gray-500 font-mono">
                  Ref: {receiptVoucherNo || deliveryId.slice(0, 8)}
                </p>
              </div>
            </div>

            <div className="py-4 space-y-3 text-xs text-gray-600 dark:text-gray-300">
              <p>Are you sure you want to permanently delete this delivery log entry?</p>

              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60 space-y-1">
                <div className="flex justify-between">
                  <span className="text-gray-500">Material:</span>
                  <span className="font-bold text-gray-900 dark:text-white">{itemDescription}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Quantity:</span>
                  <span className="font-mono font-bold text-rose-600">{Number(quantity).toLocaleString()} {unit}</span>
                </div>
              </div>

              {error && (
                <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700 dark:text-rose-300 text-xs">
                  {error}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-3 py-1.5 text-xs font-medium rounded-xl border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 cursor-pointer"
              >
                Keep Record
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isPending}
                className="px-4 py-1.5 text-xs font-semibold rounded-xl bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-50 cursor-pointer"
              >
                {isPending ? "Deleting..." : "Confirm Deletion"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

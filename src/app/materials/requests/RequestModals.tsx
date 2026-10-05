"use client";

import { useState, useTransition, useMemo } from "react";
import {
  PackageCheck,
  Plus,
  X,
  Loader2,
  CheckCircle2,
  XCircle,
  FileText,
  Warehouse,
  ArrowDownToLine,
  Truck,
  Building,
} from "lucide-react";
import { updateRequestStatus, issueStoreVoucher, receiveStoreGoods } from "./actions";
import { SearchableSelect, SelectOption } from "@/components/common/SearchableSelect";

interface StoreOption {
  id: string;
  name: string;
  location?: string | null;
}

interface MaterialOption {
  id: string;
  code: string;
  name: string;
  uom: string;
}

interface ProjectOption {
  id: string;
  name: string;
  code: string;
}

export function StoreIssueModal({
  requestId,
  requestNo,
  projectName,
  items,
  stores,
}: {
  requestId: string;
  requestNo: string;
  projectName?: string | null;
  items: { materialName: string; quantity: number; uom: string }[];
  stores: StoreOption[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [selectedStoreId, setSelectedStoreId] = useState(stores[0]?.id || "");

  const storeOptions: SelectOption[] = useMemo(
    () =>
      stores.map((s) => ({
        value: s.id,
        label: s.name,
        subLabel: s.location || "Store Depot",
        badge: "Depot",
        badgeColor: "blue" as const,
      })),
    [stores]
  );

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const res = await issueStoreVoucher(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        alert(res.message || "Failed to issue Store Issue Voucher.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-colors"
      >
        <PackageCheck className="w-3.5 h-3.5" />
        Issue SIV
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-lg w-full p-6 relative animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800">
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  <PackageCheck className="w-5 h-5 text-blue-600" />
                  Store Issue Voucher Authorization (SIV)
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                  Requisition: {requestNo} {projectName ? `• ${projectName}` : ""}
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
              <input type="hidden" name="requestId" value={requestId} />

              {/* Items Summary Schedule */}
              <div className="bg-gray-50 dark:bg-slate-950/60 p-3 rounded-xl border border-gray-100 dark:border-slate-800">
                <span className="block text-[10px] uppercase font-bold text-gray-400 mb-2">
                  Approved Requisition Items ({items.length})
                </span>
                <ul className="space-y-1.5">
                  {items.map((it, idx) => (
                    <li key={idx} className="flex justify-between items-center text-gray-800 dark:text-gray-200">
                      <span className="font-medium truncate pr-2">{it.materialName}</span>
                      <span className="font-mono font-bold whitespace-nowrap text-blue-600 dark:text-blue-400">
                        {it.quantity} {it.uom}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Issuing Store Selection */}
              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Issuing Warehouse / Store Depot *
                </label>
                <SearchableSelect
                  options={storeOptions}
                  value={selectedStoreId}
                  onChange={(val) => setSelectedStoreId(val)}
                  name="storeId"
                  required
                  placeholder="Select issuing store depot..."
                />
              </div>

              {/* Remarks */}
              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Storekeeper Notes / Gate Pass Ref
                </label>
                <input
                  type="text"
                  name="remarks"
                  placeholder="e.g. Issued for Corridor Terminal Column Castings; Transport via Isuzu FSR"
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
                  Confirm SIV & Deduct Inventory
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function GoodsReceiptModal({
  stores,
  materials,
  projects,
}: {
  stores: StoreOption[];
  materials: MaterialOption[];
  projects: ProjectOption[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [selectedStoreId, setSelectedStoreId] = useState(stores[0]?.id || "");
  const [selectedMaterialId, setSelectedMaterialId] = useState(materials[0]?.id || "");
  const [selectedProjectId, setSelectedProjectId] = useState("NONE");

  const storeOptions: SelectOption[] = useMemo(
    () =>
      stores.map((s) => ({
        value: s.id,
        label: s.name,
        subLabel: s.location || "Store Depot",
        badge: "Depot",
        badgeColor: "blue" as const,
      })),
    [stores]
  );

  const materialOptions: SelectOption[] = useMemo(
    () =>
      materials.map((m) => ({
        value: m.id,
        label: m.name,
        subLabel: m.code,
        badge: m.uom,
        badgeColor: "emerald" as const,
      })),
    [materials]
  );

  const projectOptions: SelectOption[] = useMemo(
    () => [
      {
        value: "NONE",
        label: "-- Central Stock Reserve (Unallocated) --",
        subLabel: "General Warehouse Buffer",
        badge: "Central",
        badgeColor: "amber" as const,
      },
      ...projects.map((p) => ({
        value: p.id,
        label: p.name,
        subLabel: p.code,
        badge: "Project",
        badgeColor: "blue" as const,
      })),
    ],
    [projects]
  );

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const res = await receiveStoreGoods(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        alert(res.message || "Failed to log Goods Receipt Note.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-xs font-semibold text-xs tracking-wide transition-all"
      >
        <ArrowDownToLine className="w-4 h-4" />
        Log Goods Receipt (GRN)
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-lg w-full p-6 relative animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600">
                  <ArrowDownToLine className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Goods Receiving Note (GRN / SRV)
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Receive incoming bulk materials directly into warehouse inventory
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
              {/* Warehouse Store */}
              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Receiving Warehouse / Yard *
                </label>
                <SearchableSelect
                  options={storeOptions}
                  value={selectedStoreId}
                  onChange={(val) => setSelectedStoreId(val)}
                  name="storeId"
                  required
                  placeholder="Select receiving warehouse store / yard..."
                />
              </div>

              {/* Material Item & Quantity */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Material Item *
                  </label>
                  <SearchableSelect
                    options={materialOptions}
                    value={selectedMaterialId}
                    onChange={(val) => setSelectedMaterialId(val)}
                    name="materialId"
                    required
                    placeholder="Search material SKU or name..."
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Quantity Received *
                  </label>
                  <input
                    type="number"
                    name="quantity"
                    required
                    min="1"
                    step="0.1"
                    placeholder="e.g. 500"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              {/* Supplier & Waybill Reference */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Supplier / Hauler Name
                  </label>
                  <input
                    type="text"
                    name="supplierName"
                    placeholder="e.g. Dangote Cement PLC, East Steel"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Waybill / Delivery Note Ref
                  </label>
                  <input
                    type="text"
                    name="waybillRef"
                    placeholder="e.g. WB-ETH-84920"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              {/* Project Destination (Optional) */}
              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Allocated Project Site (Optional)
                </label>
                <SearchableSelect
                  options={projectOptions}
                  value={selectedProjectId}
                  onChange={(val) => setSelectedProjectId(val)}
                  name="projectId"
                  placeholder="Select allocated construction project site (Optional)..."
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
                  className="px-5 py-2 font-medium rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Confirm Goods Receipt (GRN)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function ApproveRejectButtons({ requestId }: { requestId: string }) {
  const [isPending, startTransition] = useTransition();

  const handleApprove = () => {
    startTransition(async () => {
      const res = await updateRequestStatus(requestId, "APPROVED");
      if (!res.success) alert(res.message || "Failed to approve request.");
    });
  };

  const handleReject = () => {
    if (!confirm("Confirm rejection of this material requisition?")) return;
    startTransition(async () => {
      const res = await updateRequestStatus(requestId, "REJECTED");
      if (!res.success) alert(res.message || "Failed to reject request.");
    });
  };

  return (
    <div className="flex items-center gap-1.5">
      <button
        onClick={handleApprove}
        disabled={isPending}
        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors disabled:opacity-50"
      >
        {isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle2 className="w-3 h-3" />}
        Approve
      </button>

      <button
        onClick={handleReject}
        disabled={isPending}
        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg border border-red-300 dark:border-red-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors disabled:opacity-50"
      >
        <XCircle className="w-3 h-3" />
        Reject
      </button>
    </div>
  );
}

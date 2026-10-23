"use client";

import { useState, useTransition, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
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
  Eye,
  Edit3,
  Trash2,
  Printer,
  Calendar,
  AlertTriangle,
} from "lucide-react";
import {
  updateRequestStatus,
  issueStoreVoucher,
  receiveStoreGoods,
  deleteMaterialRequest,
  updateMaterialRequest,
} from "./actions";
import { SearchableSelect, SelectOption } from "@/components/common/SearchableSelect";
import { WorkflowApprovalAction } from "@/components/common/WorkflowApprovalAction";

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

export function ApproveRejectButtons({
  requestId,
  requestNo,
  currentStatus = "PENDING",
  compact = true,
}: {
  requestId: string;
  requestNo?: string;
  currentStatus?: string;
  compact?: boolean;
}) {
  return (
    <WorkflowApprovalAction
      entityType="MaterialRequest"
      entityId={requestId}
      entityTitle={requestNo || "Requisition"}
      currentStatus={currentStatus}
      compact={compact}
      requiredTier={2}
    />
  );
}

export function ViewMaterialRequestModal({
  request,
  variant = "icon",
}: {
  request: any;
  variant?: "icon" | "button";
}) {
  const [isOpen, setIsOpen] = useState(false);

  const formattedDate = new Date(request.createdAt).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "APPROVED":
        return "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800";
      case "ISSUED":
        return "bg-blue-100 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300 border-blue-300 dark:border-blue-800";
      case "REJECTED":
        return "bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300 border-rose-300 dark:border-rose-800";
      default:
        return "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border-amber-300 dark:border-amber-800";
    }
  };

  return (
    <>
      {variant === "button" ? (
        <button
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>View</span>
        </button>
      ) : (
        <button
          onClick={() => setIsOpen(true)}
          className="p-1.5 text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-lg transition-colors"
          title="View Requisition Details"
        >
          <Eye className="w-3.5 h-3.5" />
        </button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in text-left">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-start bg-slate-50 dark:bg-slate-800/50">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900 px-2 py-0.5 rounded">
                    {request.requestNo}
                  </span>
                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${getStatusBadge(request.status)}`}>
                    {request.status.replace("_", " ")}
                  </span>
                  {request.requestType === "MR_EQ" && (
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-purple-100 text-purple-800 dark:bg-purple-950/70 dark:text-purple-300">
                      Plant &amp; Spare Requisition
                    </span>
                  )}
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {request.project ? request.project.name : "Central Stock Requisition"}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
                  <span>Logged: {formattedDate}</span>
                  <span>&bull;</span>
                  <span>Requestor: {request.requestor ? `${request.requestor.firstName} ${request.requestor.lastName}` : "Site Foreman"}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 text-lg"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              {/* Equipment Metadata if applicable */}
              {(request.plateNumber || request.chassisNo || request.modelNo || request.currentSmu) && (
                <div className="p-3 bg-purple-50/60 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-900/60 rounded-xl">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-purple-800 dark:text-purple-300 mb-2 flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5" />
                    Target Machinery / Plant Specifications
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-slate-700 dark:text-slate-300 font-mono">
                    <div>
                      <span className="text-[10px] text-slate-400 block font-sans">Plate No.</span>
                      <span className="font-bold">{request.plateNumber || "N/A"}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block font-sans">Model</span>
                      <span className="font-bold">{request.modelNo || "N/A"}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block font-sans">Chassis No.</span>
                      <span className="font-bold">{request.chassisNo || "N/A"}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block font-sans">Operating SMU</span>
                      <span className="font-bold">{request.currentSmu ? `${request.currentSmu} Hrs` : "N/A"}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Purpose / Technical Narrative */}
              {request.purposeDescription && (
                <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Purpose &amp; Application Description
                  </span>
                  <p className="text-slate-800 dark:text-slate-200 italic">
                    &ldquo;{request.purposeDescription}&rdquo;
                  </p>
                </div>
              )}

              {/* Requisition Line Items Table */}
              <div>
                <h4 className="font-bold text-slate-900 dark:text-white uppercase tracking-wider text-[11px] mb-2 flex items-center justify-between">
                  <span>Requisition Items ({request.items.length})</span>
                  <span className="text-[10px] text-slate-500 font-normal">Standard Warehouse Model 12</span>
                </h4>
                <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 font-semibold">
                      <tr>
                        <th className="py-2 px-3">Item Code</th>
                        <th className="py-2 px-3">Description / Name</th>
                        <th className="py-2 px-3 text-right">Requested Qty</th>
                        <th className="py-2 px-3 text-right">Unit of Measure</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {request.items?.map((item: any) => (
                        <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                          <td className="py-2.5 px-3 font-mono font-bold text-blue-600 dark:text-blue-400">
                            {item.material.code}
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-medium text-slate-900 dark:text-white">{item.material.name}</div>
                            {item.material.partNumber && (
                              <div className="text-[10px] text-purple-600 font-mono">Part #{item.material.partNumber}</div>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-800 dark:text-slate-200">
                            {item.quantity}
                          </td>
                          <td className="py-2.5 px-3 text-right text-slate-500">
                            {item.material.uom}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Approval Review Details */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Resident Engineer / PM Review</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {request.approver ? `${request.approver.firstName} ${request.approver.lastName}` : "Pending PM Approval"}
                  </span>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Warehouse Store Action</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {request.status === "ISSUED" ? "Store Issue Voucher (SIV) Issued" : request.status === "APPROVED" ? "Ready for Storekeeper SIV" : "Awaiting Authorization"}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center">
                <Link
                  href={`/materials/requests/reports/requisition-slip?id=${request.id}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 font-semibold"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Official Requisition (OF-012)</span>
                </Link>

                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function EditMaterialRequestModal({
  request,
  projects = [],
  variant = "icon",
}: {
  request: {
    id: string;
    requestNo: string;
    requestType?: string | null;
    status: string;
    projectId?: string | null;
    project?: { id: string; code: string; name: string } | null;
    chassisNo?: string | null;
    modelNo?: string | null;
    plateNumber?: string | null;
    currentSmu?: number | any | null;
    purposeDescription?: string | null;
  };
  projects?: { id: string; code: string; name: string }[];
  variant?: "icon" | "button";
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const isIssued = request.status === "ISSUED";

  const [requestType, setRequestType] = useState<"GENERAL" | "MR_EQ" | "URGENT" | "TRANSFER">(
    (request.requestType as any) || "GENERAL"
  );
  const [projectId, setProjectId] = useState<string>(request.projectId || request.project?.id || "");
  const [chassisNo, setChassisNo] = useState(request.chassisNo || "");
  const [modelNo, setModelNo] = useState(request.modelNo || "");
  const [plateNumber, setPlateNumber] = useState(request.plateNumber || "");
  const [currentSmu, setCurrentSmu] = useState<number | string>(
    request.currentSmu !== null && request.currentSmu !== undefined ? Number(request.currentSmu) : ""
  );
  const [purposeDescription, setPurposeDescription] = useState(request.purposeDescription || "");
  const [status, setStatus] = useState(request.status);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const formData = new FormData();
    formData.append("id", request.id);
    formData.append("requestType", requestType);
    if (projectId) formData.append("projectId", projectId);
    if (chassisNo) formData.append("chassisNo", chassisNo);
    if (modelNo) formData.append("modelNo", modelNo);
    if (plateNumber) formData.append("plateNumber", plateNumber);
    if (currentSmu !== "") formData.append("currentSmu", String(currentSmu));
    if (purposeDescription) formData.append("purposeDescription", purposeDescription);
    formData.append("status", status);

    startTransition(async () => {
      const res = await updateMaterialRequest(formData);
      if (res.success) {
        setIsOpen(false);
        router.refresh();
      } else {
        setError(res.message || "Failed to update requisition.");
      }
    });
  };

  return (
    <>
      {variant === "button" ? (
        <button
          onClick={() => setIsOpen(true)}
          disabled={isIssued}
          title={isIssued ? "Cannot modify fulfilled requisition" : "Edit Requisition"}
          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:hover:bg-blue-900/60 dark:text-blue-300 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span>Edit</span>
        </button>
      ) : (
        <button
          onClick={() => setIsOpen(true)}
          disabled={isIssued}
          title={isIssued ? "Cannot edit fulfilled requisition (SIV issued)" : "Edit Requisition"}
          className="p-1.5 text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
        >
          <Edit3 className="w-3.5 h-3.5" />
        </button>
      )}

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
                    Edit Material Requisition
                  </h3>
                  <p className="text-xs text-gray-500 font-mono">
                    Ref: {request.requestNo}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1"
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
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Requisition Type *
                  </label>
                  <select
                    value={requestType}
                    onChange={(e) => setRequestType(e.target.value as any)}
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white"
                  >
                    <option value="GENERAL">GENERAL (Standard Site)</option>
                    <option value="MR_EQ">MR_EQ (Equipment / Machinery)</option>
                    <option value="URGENT">URGENT (Critical Breakdown)</option>
                    <option value="TRANSFER">TRANSFER (Inter-Site)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Approval Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white"
                  >
                    <option value="PENDING_PM">PENDING_PM (Project Manager)</option>
                    <option value="APPROVED">APPROVED (Authorized)</option>
                    <option value="REJECTED">REJECTED</option>
                  </select>
                </div>
              </div>

              {projects.length > 0 && (
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Destination Project
                  </label>
                  <select
                    value={projectId}
                    onChange={(e) => setProjectId(e.target.value)}
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white"
                  >
                    <option value="">Head Office / General Pool</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code} - {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {requestType === "MR_EQ" && (
                <div className="p-3 bg-amber-50/50 dark:bg-amber-950/20 rounded-xl border border-amber-200 dark:border-amber-800/40 space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300 block">
                    Equipment / Vehicle Fleet Metadata
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] text-gray-500 mb-0.5">Plate Number</label>
                      <input
                        type="text"
                        value={plateNumber}
                        onChange={(e) => setPlateNumber(e.target.value)}
                        placeholder="e.g. 3-45812 AA"
                        className="w-full text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-1.5 text-gray-900 dark:text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-gray-500 mb-0.5">Model / Type</label>
                      <input
                        type="text"
                        value={modelNo}
                        onChange={(e) => setModelNo(e.target.value)}
                        placeholder="e.g. CAT 320D"
                        className="w-full text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-1.5 text-gray-900 dark:text-white"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] text-gray-500 mb-0.5">Chassis / Frame #</label>
                      <input
                        type="text"
                        value={chassisNo}
                        onChange={(e) => setChassisNo(e.target.value)}
                        placeholder="Chassis / VIN"
                        className="w-full text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-1.5 text-gray-900 dark:text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-gray-500 mb-0.5">SMU / Hours Reading</label>
                      <input
                        type="number"
                        step="0.1"
                        value={currentSmu}
                        onChange={(e) => setCurrentSmu(e.target.value)}
                        placeholder="Hours / Odometer"
                        className="w-full text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-1.5 text-gray-900 dark:text-white font-mono"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Purpose / Site Justification
                </label>
                <textarea
                  rows={2}
                  value={purposeDescription}
                  onChange={(e) => setPurposeDescription(e.target.value)}
                  placeholder="Justification for site requisition..."
                  className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-1.5 text-xs font-medium rounded-xl border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-1.5 text-xs font-semibold rounded-xl bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50"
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

export function DeleteMaterialRequestButton({

  requestId,
  requestNo,
  status,
  variant = "icon",
}: {
  requestId: string;
  requestNo: string;
  status: string;
  variant?: "icon" | "button";
}) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const isIssued = status === "ISSUED";

  const handleDelete = () => {
    if (isIssued) {
      alert("Cannot delete requisition: Store Issue Voucher (SIV) has already been authorized and stock deducted.");
      return;
    }

    if (!confirm(`Are you sure you want to delete material requisition ${requestNo}? This action cannot be undone.`)) {
      return;
    }

    startTransition(async () => {
      const res = await deleteMaterialRequest(requestId);
      if (res.success) {
        router.refresh();
      } else {
        alert(res.message || "Failed to delete material requisition.");
      }
    });
  };

  return variant === "button" ? (
    <button
      onClick={handleDelete}
      disabled={isIssued || isPending}
      title={isIssued ? "Cannot delete fulfilled requisition" : "Delete Requisition"}
      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 dark:text-rose-300 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
    >
      <Trash2 className="w-3.5 h-3.5" />
      <span>Delete</span>
    </button>
  ) : (
    <button
      onClick={handleDelete}
      disabled={isIssued || isPending}
      title={isIssued ? "Cannot delete fulfilled requisition (SIV issued)" : "Delete Requisition"}
      className="p-1.5 text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
    >
      <Trash2 className="w-3.5 h-3.5" />
    </button>
  );
}

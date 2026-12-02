"use client";

import React, { useState, useTransition, useMemo } from "react";
import {
  receiveGoodsNote,
  receiveGoodsFromPurchaseOrder,
  issueStoreVoucher,
  transferStoreVoucher,
  returnMaterialVoucher,
  reconcileStockBalance,
  updateInventoryTransaction,
  deleteInventoryTransaction,
} from "./actions";
import { GoodsReceivingNoteModal, GRNDetail } from "@/components/common/GoodsReceivingNoteModal";
import { formatETB } from "@/lib/statutoryTaxes";
import { SearchableSelect, SelectOption } from "@/components/common/SearchableSelect";
import {
  Upload,
  Download,
  ArrowRightLeft,
  Package,
  X,
  AlertTriangle,
  CheckCircle2,
  Building2,
  Layers,
  MapPin,
  Scale,
  ClipboardCheck,
  TrendingDown,
  TrendingUp,
  Fuel,
  FileText,
  Eye,
  Edit3,
  Trash2,
} from "lucide-react";

interface MaterialSummary {
  id: string;
  code: string;
  name: string;
  category: string;
  uom: string;
  unitCost: number | any;
  inventory?: {
    id: string;
    quantityOnHand: number;
    reorderLevel: number;
    store: {
      id: string;
      name: string;
      location: string | null;
    };
  }[];
}

interface StoreSummary {
  id: string;
  name: string;
  location: string | null;
}

interface ProjectSummary {
  id: string;
  code: string;
  name: string;
}

export interface ApprovedPOOption {
  id: string;
  poNumber: string;
  orderDate: string;
  supplierName: string;
  supplierCode: string;
  supplierTin: string | null;
  projectName: string;
  projectId: string | null;
  status: string;
  lines: Array<{
    id: string;
    materialId: string;
    materialName: string;
    materialCode: string;
    uom: string;
    quantity: number;
    receivedQuantity: number;
    unitPrice: number;
  }>;
}

export function ReceiveGoodsFromPOModal({
  stores,
  approvedPurchaseOrders = [],
}: {
  stores: StoreSummary[];
  approvedPurchaseOrders?: ApprovedPOOption[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [successGRN, setSuccessGRN] = useState<GRNDetail | null>(null);

  const [selectedPoId, setSelectedPoId] = useState<string>(approvedPurchaseOrders[0]?.id || "");
  const [storeId, setStoreId] = useState<string>(stores[0]?.id || "");
  const [deliveryNoteNo, setDeliveryNoteNo] = useState<string>("");
  const [inspectionStatus, setInspectionStatus] = useState<string>("PASSED");
  const [inspectedBy, setInspectedBy] = useState<string>("Ato Melaku Kebede (Store Inspector)");
  const [remarks, setRemarks] = useState<string>("");

  const selectedPO = approvedPurchaseOrders.find((p) => p.id === selectedPoId);

  const poOptions: SelectOption[] = useMemo(() => {
    return approvedPurchaseOrders.map((po) => ({
      value: po.id,
      label: `${po.poNumber} — ${po.supplierName}`,
      subLabel: `${po.projectName} • ${po.lines.length} line item${po.lines.length === 1 ? "" : "s"} • Ordered: ${new Date(po.orderDate).toLocaleDateString()}`,
      badge: po.status,
      badgeColor: po.status === "APPROVED" ? ("emerald" as const) : ("amber" as const),
      data: po,
    }));
  }, [approvedPurchaseOrders]);

  const storeOptions: SelectOption[] = useMemo(() => {
    return stores.map((s) => ({
      value: s.id,
      label: s.name,
      subLabel: s.location || "Store Depot",
      badge: "Store",
      badgeColor: "blue" as const,
    }));
  }, [stores]);

  const [receiveLines, setReceiveLines] = useState<Array<{
    poLineId: string;
    materialId: string;
    materialName: string;
    materialCode: string;
    uom: string;
    orderedQty: number;
    receivedQty: number;
    remainingQty: number;
    currentReceiveQty: number;
    unitPrice: number;
  }>>([]);

  const handlePoChange = (poId: string) => {
    setSelectedPoId(poId);
    const po = approvedPurchaseOrders.find((p) => p.id === poId);
    if (po) {
      setReceiveLines(
        po.lines.map((l) => {
          const rem = Math.max(0, l.quantity - (l.receivedQuantity || 0));
          return {
            poLineId: l.id,
            materialId: l.materialId,
            materialName: l.materialName,
            materialCode: l.materialCode,
            uom: l.uom,
            orderedQty: l.quantity,
            receivedQty: l.receivedQuantity || 0,
            remainingQty: rem,
            currentReceiveQty: rem,
            unitPrice: l.unitPrice,
          };
        })
      );
    }
  };

  const updateReceiveQty = (idx: number, qty: number) => {
    const updated = [...receiveLines];
    const max = updated[idx].remainingQty;
    updated[idx].currentReceiveQty = Math.max(0, Math.min(qty, max));
    setReceiveLines(updated);
  };

  const totalBatchValue = receiveLines.reduce(
    (sum, l) => sum + (l.currentReceiveQty * l.unitPrice),
    0
  );

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!selectedPoId || !storeId) {
      setError("Please select a Purchase Order and target warehouse store.");
      return;
    }

    const payload = receiveLines.map((l) => ({
      poLineId: l.poLineId,
      materialId: l.materialId,
      quantityReceived: l.currentReceiveQty,
      unitPrice: l.unitPrice,
    }));

    const formData = new FormData();
    formData.append("poId", selectedPoId);
    formData.append("storeId", storeId);
    formData.append("deliveryNoteNo", deliveryNoteNo);
    formData.append("inspectionStatus", inspectionStatus);
    formData.append("inspectedBy", inspectedBy);
    formData.append("remarks", remarks);
    formData.append("itemsJson", JSON.stringify(payload));

    startTransition(async () => {
      const res = await receiveGoodsFromPurchaseOrder(formData);
      if (res.success) {
        const storeObj = stores.find((s) => s.id === storeId);
        setSuccessGRN({
          id: res.voucherNo || "GRN-NEW",
          voucherNo: res.voucherNo || "GRN-2026-0001",
          date: new Date().toISOString(),
          poNumber: selectedPO?.poNumber || "PO-001",
          deliveryNoteNo: deliveryNoteNo || "Waybill",
          supplierName: selectedPO?.supplierName || "Supplier",
          supplierTin: selectedPO?.supplierTin || "Verified",
          storeName: storeObj?.name || "Main Warehouse",
          projectName: selectedPO?.projectName || "Central",
          receivedByName: "Storekeeper",
          inspectedByName: inspectedBy,
          remarks,
          items: receiveLines
            .filter((l) => l.currentReceiveQty > 0)
            .map((l) => ({
              id: l.poLineId,
              materialCode: l.materialCode,
              materialName: l.materialName,
              uom: l.uom,
              quantityReceived: l.currentReceiveQty,
              unitPrice: l.unitPrice,
              totalValue: l.currentReceiveQty * l.unitPrice,
              inspectionStatus,
            })),
        });
        setIsOpen(false);
      } else {
        setError(res.message || "Failed to process GRN from PO.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => {
          setIsOpen(true);
          if (approvedPurchaseOrders.length > 0 && receiveLines.length === 0) {
            handlePoChange(approvedPurchaseOrders[0].id);
          }
        }}
        className="w-full flex items-center gap-3 p-3 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:bg-white dark:hover:bg-slate-800 hover:border-blue-300 dark:hover:border-blue-700 hover:shadow-xs text-left transition-all group cursor-pointer"
      >
        <div className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900/60 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
          <ClipboardCheck className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div className="font-bold text-xs text-slate-900 dark:text-white truncate">Model 19 (PO GRN)</div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">Fulfill Purchase Order</div>
        </div>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-3xl w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-xl text-blue-600 dark:text-blue-400">
                  <ClipboardCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Goods Receiving Note (Model 19 - የዕቃ መቀበያ ሰነድ)
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Step 5 in Ethiopian P2P Flow. Receive physical delivery against an authorized Purchase Order (PO)
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="mt-4 p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl flex items-center space-x-2 text-xs text-red-700 dark:text-red-300">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              {/* Select Approved PO */}
              <div className="p-3.5 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/40 rounded-xl">
                <label className="block text-xs font-bold uppercase tracking-wider text-blue-800 dark:text-blue-300 mb-1">
                  Select Approved Purchase Order (PO) *
                </label>
                <SearchableSelect
                  options={poOptions}
                  value={selectedPoId}
                  onChange={(val) => handlePoChange(val)}
                  placeholder="Search approved PO by number, supplier, or site..."
                  name="poId"
                  required
                />

                {selectedPO && (
                  <div className="mt-2 text-[11px] text-gray-600 dark:text-gray-300 grid grid-cols-3 gap-2 pt-2 border-t border-blue-200 dark:border-blue-900/40 font-medium">
                    <div>Supplier: <span className="font-bold text-gray-900 dark:text-white">{selectedPO.supplierName}</span></div>
                    <div>TIN: <span className="font-mono text-gray-900 dark:text-white">{selectedPO.supplierTin || "Verified Active"}</span></div>
                    <div>Site: <span className="font-semibold text-gray-900 dark:text-white">{selectedPO.projectName}</span></div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Receiving Warehouse / Store *
                  </label>
                  <SearchableSelect
                    options={storeOptions}
                    value={storeId}
                    onChange={(val) => setStoreId(val)}
                    placeholder="Search receiving store..."
                    name="storeId"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Supplier Delivery Note / Waybill No.
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. WB-2026-9041 / የማድረሻ ሰነድ ቁጥር"
                    value={deliveryNoteNo}
                    onChange={(e) => setDeliveryNoteNo(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Quality Inspection Status
                  </label>
                  <select
                    value={inspectionStatus}
                    onChange={(e) => setInspectionStatus(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-gray-900 dark:text-white"
                  >
                    <option value="PASSED">PASSED (All specs & conditions verified)</option>
                    <option value="CONDITIONALLY_ACCEPTED">CONDITIONALLY ACCEPTED (Minor defect, cleared)</option>
                    <option value="REJECTED">REJECTED (Non-compliant)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Inspecting Engineer / Officer
                  </label>
                  <input
                    type="text"
                    value={inspectedBy}
                    onChange={(e) => setInspectedBy(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              {/* PO Line Items Delivery Table */}
              <div className="border border-gray-200 dark:border-slate-700 rounded-xl p-3 bg-gray-50/50 dark:bg-slate-800/40 space-y-2">
                <div className="text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                  Line Items to Receive (Model 19 Intake)
                </div>

                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {receiveLines.map((line, idx) => (
                    <div
                      key={line.poLineId}
                      className="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-gray-200 dark:border-slate-800 text-xs grid grid-cols-12 gap-2 items-center"
                    >
                      <div className="col-span-5">
                        <div className="font-bold text-gray-900 dark:text-white">{line.materialName}</div>
                        <div className="text-[10px] text-gray-500 font-mono">
                          Ordered: {line.orderedQty} {line.uom} | Prev. Recv: {line.receivedQty} {line.uom}
                        </div>
                      </div>

                      <div className="col-span-2 text-center">
                        <span className="text-[10px] text-gray-500 block">Remaining:</span>
                        <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                          {line.remainingQty} {line.uom}
                        </span>
                      </div>

                      <div className="col-span-2">
                        <label className="text-[9px] text-gray-500 block mb-0.5">Intake Qty:</label>
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          max={line.remainingQty}
                          value={line.currentReceiveQty}
                          onChange={(e) => updateReceiveQty(idx, parseFloat(e.target.value) || 0)}
                          className="w-full px-2 py-1 rounded border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs font-mono font-bold text-emerald-600 text-right"
                        />
                      </div>

                      <div className="col-span-3 text-right">
                        <span className="text-[10px] text-gray-500 block font-mono">
                          @ {line.unitPrice.toFixed(2)} ETB
                        </span>
                        <span className="font-mono font-bold text-gray-900 dark:text-white text-xs">
                          ETB {(line.currentReceiveQty * line.unitPrice).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-2 border-t border-gray-200 dark:border-slate-700 flex justify-between items-center text-xs">
                  <span className="text-gray-500 font-medium">Total Model 19 Batch Valuation:</span>
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                    {formatETB(totalBatchValue)}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Storekeeper Notes / Remarks
                </label>
                <textarea
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  rows={2}
                  placeholder="e.g. Unloaded at Bay 2, cement bags counted and sound, no damaged packaging..."
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-gray-900 dark:text-white resize-none"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending || receiveLines.length === 0}
                  className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow disabled:opacity-50 flex items-center space-x-1.5"
                >
                  <span>{isPending ? "Posting GRN..." : "Certify & Stock Model 19"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Model 19 Certificate Viewer */}
      <GoodsReceivingNoteModal
        grn={successGRN}
        onClose={() => setSuccessGRN(null)}
      />
    </>
  );
}

export function ReceiveGoodsModal({
  stores,
  materials,
}: {
  stores: StoreSummary[];
  materials: MaterialSummary[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [selectedStoreId, setSelectedStoreId] = useState<string>(stores[0]?.id || "");
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>(materials[0]?.id || "");

  const storeOptions: SelectOption[] = useMemo(() => {
    return stores.map((s) => ({
      value: s.id,
      label: s.name,
      subLabel: s.location || "Store Depot",
      badge: "Warehouse",
      badgeColor: "blue" as const,
    }));
  }, [stores]);

  const materialOptions: SelectOption[] = useMemo(() => {
    return materials.map((m) => {
      const totalStock = m.inventory?.reduce((acc, inv) => acc + (inv.quantityOnHand || 0), 0) ?? 0;
      return {
        value: m.id,
        label: `[${m.code}] ${m.name}`,
        subLabel: `${m.category} • Cost: ${formatETB(m.unitCost || 0)}/${m.uom}`,
        badge: `${totalStock} ${m.uom}`,
        badgeColor: totalStock > 0 ? ("emerald" as const) : ("slate" as const),
        data: m,
      };
    });
  }, [materials]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await receiveGoodsNote(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        setError(res.message || "Failed to receive goods.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="w-full flex items-center gap-3 p-3 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:bg-white dark:hover:bg-slate-800 hover:border-emerald-300 dark:hover:border-emerald-700 hover:shadow-xs text-left transition-all group cursor-pointer"
      >
        <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/60 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
          <Upload className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div className="font-bold text-xs text-slate-900 dark:text-white truncate">Receive Goods (GRN)</div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">Supplier Intake</div>
        </div>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-emerald-50 dark:bg-emerald-900/30 rounded-xl text-emerald-600 dark:text-emerald-400">
                  <Upload className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Goods Receiving Note (GRN / SRV)
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Warehouse Store Stock Inward Intake
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-500 dark:hover:text-gray-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Receiving Store Location *
                </label>
                <SearchableSelect
                  options={storeOptions}
                  value={selectedStoreId}
                  onChange={(val) => setSelectedStoreId(val)}
                  placeholder="Search receiving store..."
                  name="storeId"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Material Item *
                </label>
                <SearchableSelect
                  options={materialOptions}
                  value={selectedMaterialId}
                  onChange={(val) => setSelectedMaterialId(val)}
                  placeholder="Search material item..."
                  name="materialId"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Quantity Received *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="quantity"
                    required
                    placeholder="e.g. 500"
                    className="w-full px-3 py-2 text-xs font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Unit Cost (ETB)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="unitPrice"
                    placeholder="e.g. 1450.00"
                    className="w-full px-3 py-2 text-xs font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Supplier Delivery Note / Invoice Ref
                </label>
                <input
                  type="text"
                  name="supplierInvoice"
                  placeholder="e.g. DN-DANGOTE-89412"
                  className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Storekeeper Notes / Quality Remarks
                </label>
                <textarea
                  name="remarks"
                  rows={2}
                  placeholder="e.g. Visual bag inspection sound, no moisture damage, standard batch delivery."
                  className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex items-center px-4 py-1.5 text-xs font-semibold rounded-lg text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 transition-colors"
                >
                  {isPending ? "Posting GRN..." : "Generate GRN Inward"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function IssueMaterialModal({
  stores,
  materials,
  projects,
}: {
  stores: StoreSummary[];
  materials: MaterialSummary[];
  projects: ProjectSummary[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [selectedStoreId, setSelectedStoreId] = useState<string>(stores[0]?.id || "");
  const [selectedProjectId, setSelectedProjectId] = useState<string>(projects[0]?.id || "");
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>(materials[0]?.id || "");

  const storeOptions: SelectOption[] = useMemo(() => {
    return stores.map((s) => ({
      value: s.id,
      label: s.name,
      subLabel: s.location || "Issuing Store Depot",
      badge: "Store",
      badgeColor: "blue" as const,
    }));
  }, [stores]);

  const projectOptions: SelectOption[] = useMemo(() => {
    return projects.map((p) => ({
      value: p.id,
      label: `[${p.code}] ${p.name}`,
      subLabel: "Destination Project Site",
      badge: "Project",
      badgeColor: "purple" as const,
    }));
  }, [projects]);

  const selectedMaterial = useMemo(
    () => materials.find((m) => m.id === selectedMaterialId),
    [materials, selectedMaterialId]
  );

  const availableInStore = useMemo(() => {
    if (!selectedMaterial?.inventory || !selectedStoreId) return 0;
    const inv = selectedMaterial.inventory.find((i) => i.store.id === selectedStoreId);
    return inv ? Number(inv.quantityOnHand) : 0;
  }, [selectedMaterial, selectedStoreId]);

  const materialOptions: SelectOption[] = useMemo(() => {
    return materials.map((m) => {
      const storeInv = m.inventory?.find((i) => i.store.id === selectedStoreId);
      const inStoreQty = storeInv ? Number(storeInv.quantityOnHand) : 0;
      const totalQty = m.inventory?.reduce((acc, i) => acc + (i.quantityOnHand || 0), 0) ?? 0;
      return {
        value: m.id,
        label: `[${m.code}] ${m.name}`,
        subLabel: `${m.category} • In Store: ${inStoreQty} ${m.uom} (Total: ${totalQty})`,
        badge: `${inStoreQty} ${m.uom}`,
        badgeColor: inStoreQty > 0 ? ("emerald" as const) : ("red" as const),
        data: m,
      };
    });
  }, [materials, selectedStoreId]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await issueStoreVoucher(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        setError(res.message || "Failed to issue store voucher.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="w-full flex items-center gap-3 p-3 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:bg-white dark:hover:bg-slate-800 hover:border-rose-300 dark:hover:border-rose-700 hover:shadow-xs text-left transition-all group cursor-pointer"
      >
        <div className="w-9 h-9 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-100 dark:border-rose-900/60 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
          <Download className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div className="font-bold text-xs text-slate-900 dark:text-white truncate">Issue Material (SIV)</div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">Dispatch to Site</div>
        </div>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-rose-50 dark:bg-rose-900/30 rounded-xl text-rose-600 dark:text-rose-400">
                  <Download className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Store Issue Voucher (SIV)
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Stock Outward Deduction to Project Site
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-500 dark:hover:text-gray-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Issuing Source Store *
                </label>
                <SearchableSelect
                  options={storeOptions}
                  value={selectedStoreId}
                  onChange={(val) => setSelectedStoreId(val)}
                  placeholder="Search issuing store..."
                  name="storeId"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Destination Construction Project *
                </label>
                <SearchableSelect
                  options={projectOptions}
                  value={selectedProjectId}
                  onChange={(val) => setSelectedProjectId(val)}
                  placeholder="Search project site..."
                  name="projectId"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Material Item *
                  </label>
                  <SearchableSelect
                    options={materialOptions}
                    value={selectedMaterialId}
                    onChange={(val) => setSelectedMaterialId(val)}
                    placeholder="Search material item..."
                    name="materialId"
                    required
                  />
                </div>

                <div className="col-span-2 sm:col-span-1">
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                      Qty to Issue *
                    </label>
                    <span className={`text-[10px] font-bold ${availableInStore > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                      Stock: {availableInStore} {selectedMaterial?.uom || ""}
                    </span>
                  </div>
                  <input
                    type="number"
                    step="0.01"
                    name="quantity"
                    required
                    placeholder="e.g. 50"
                    className="w-full px-3 py-2 text-xs font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-rose-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Purpose / Site Work Order Narration
                </label>
                <textarea
                  name="remarks"
                  rows={2}
                  placeholder="e.g. Pier column pour #3 casting as per resident engineer requisition."
                  className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex items-center px-4 py-1.5 text-xs font-semibold rounded-lg text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 transition-colors"
                >
                  {isPending ? "Issuing SIV..." : "Execute SIV Disbursement"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function TransferMaterialModal({
  stores,
  materials,
}: {
  stores: StoreSummary[];
  materials: MaterialSummary[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [sourceStoreId, setSourceStoreId] = useState<string>(stores[0]?.id || "");
  const [destinationStoreId, setDestinationStoreId] = useState<string>(stores[1]?.id || stores[0]?.id || "");
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>(materials[0]?.id || "");

  const sourceStoreOptions: SelectOption[] = useMemo(() => {
    return stores.map((s) => ({
      value: s.id,
      label: s.name,
      subLabel: s.location || "Origin Store Depot",
      badge: "Source",
      badgeColor: "blue" as const,
    }));
  }, [stores]);

  const destStoreOptions: SelectOption[] = useMemo(() => {
    return stores
      .filter((s) => s.id !== sourceStoreId)
      .map((s) => ({
        value: s.id,
        label: s.name,
        subLabel: s.location || "Destination Store Depot",
        badge: "Target",
        badgeColor: "emerald" as const,
      }));
  }, [stores, sourceStoreId]);

  const materialOptions: SelectOption[] = useMemo(() => {
    return materials.map((m) => {
      const srcInv = m.inventory?.find((i) => i.store.id === sourceStoreId);
      const srcQty = srcInv ? Number(srcInv.quantityOnHand) : 0;
      return {
        value: m.id,
        label: `[${m.code}] ${m.name}`,
        subLabel: `${m.category} • At Source: ${srcQty} ${m.uom}`,
        badge: `${srcQty} ${m.uom}`,
        badgeColor: srcQty > 0 ? ("blue" as const) : ("red" as const),
        data: m,
      };
    });
  }, [materials, sourceStoreId]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await transferStoreVoucher(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        setError(res.message || "Failed to process store transfer.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="w-full flex items-center gap-3 p-3 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:bg-white dark:hover:bg-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 hover:shadow-xs text-left transition-all group cursor-pointer"
      >
        <div className="w-9 h-9 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900/60 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
          <ArrowRightLeft className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div className="font-bold text-xs text-slate-900 dark:text-white truncate">Store Transfer (ISTV)</div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">Depot Movement</div>
        </div>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-xl text-blue-600 dark:text-blue-400">
                  <ArrowRightLeft className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Inter-Store Transfer Voucher (ISTV)
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Direct Stock Transfer Between Storage Depots
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-500 dark:hover:text-gray-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Source Store (From) *
                  </label>
                  <SearchableSelect
                    options={sourceStoreOptions}
                    value={sourceStoreId}
                    onChange={(val) => {
                      setSourceStoreId(val);
                      if (val === destinationStoreId) {
                        const fallback = stores.find((s) => s.id !== val)?.id || "";
                        setDestinationStoreId(fallback);
                      }
                    }}
                    placeholder="Search source store..."
                    name="sourceStoreId"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Destination Store (To) *
                  </label>
                  <SearchableSelect
                    options={destStoreOptions}
                    value={destinationStoreId}
                    onChange={(val) => setDestinationStoreId(val)}
                    placeholder="Search target store..."
                    name="destinationStoreId"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Material Item *
                  </label>
                  <SearchableSelect
                    options={materialOptions}
                    value={selectedMaterialId}
                    onChange={(val) => setSelectedMaterialId(val)}
                    placeholder="Search material item..."
                    name="materialId"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Transfer Quantity *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="quantity"
                    required
                    placeholder="e.g. 100"
                    className="w-full px-3 py-2 text-xs font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Haulage Truck / Transfer Remarks
                </label>
                <textarea
                  name="remarks"
                  rows={2}
                  placeholder="e.g. Dispatched via Isuzu FSR #3-4921 to replenish site depot buffer."
                  className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex items-center px-4 py-1.5 text-xs font-semibold rounded-lg text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition-colors"
                >
                  {isPending ? "Transferring..." : "Execute ISTV Transfer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function ReturnMaterialModal({
  stores,
  materials,
  projects,
}: {
  stores: StoreSummary[];
  materials: MaterialSummary[];
  projects: ProjectSummary[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [selectedStoreId, setSelectedStoreId] = useState<string>(stores[0]?.id || "");
  const [selectedProjectId, setSelectedProjectId] = useState<string>(projects[0]?.id || "");
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>(materials[0]?.id || "");

  const storeOptions: SelectOption[] = useMemo(() => {
    return stores.map((s) => ({
      value: s.id,
      label: s.name,
      subLabel: s.location || "Receiving Store Depot",
      badge: "Store",
      badgeColor: "purple" as const,
    }));
  }, [stores]);

  const projectOptions: SelectOption[] = useMemo(() => {
    return projects.map((p) => ({
      value: p.id,
      label: `[${p.code}] ${p.name}`,
      subLabel: "Returning Project Site",
      badge: "Project",
      badgeColor: "blue" as const,
    }));
  }, [projects]);

  const materialOptions: SelectOption[] = useMemo(() => {
    return materials.map((m) => {
      const totalStock = m.inventory?.reduce((acc, inv) => acc + (inv.quantityOnHand || 0), 0) ?? 0;
      return {
        value: m.id,
        label: `[${m.code}] ${m.name}`,
        subLabel: `${m.category} • Current Stock: ${totalStock} ${m.uom}`,
        badge: m.uom,
        badgeColor: "purple" as const,
        data: m,
      };
    });
  }, [materials]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await returnMaterialVoucher(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        setError(res.message || "Failed to return store goods.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="w-full flex items-center gap-3 p-3 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:bg-white dark:hover:bg-slate-800 hover:border-purple-300 dark:hover:border-purple-700 hover:shadow-xs text-left transition-all group cursor-pointer"
      >
        <div className="w-9 h-9 rounded-lg bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 border border-purple-100 dark:border-purple-900/60 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
          <Package className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div className="font-bold text-xs text-slate-900 dark:text-white truncate">Return Material (SRV)</div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">Site Surplus Return</div>
        </div>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-purple-50 dark:bg-purple-900/30 rounded-xl text-purple-600 dark:text-purple-400">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Store Return Voucher (SRV)
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Return Unused Site Surplus Back to Warehouse
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-500 dark:hover:text-gray-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Receiving Store *
                </label>
                <SearchableSelect
                  options={storeOptions}
                  value={selectedStoreId}
                  onChange={(val) => setSelectedStoreId(val)}
                  placeholder="Search receiving store..."
                  name="storeId"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Returning Construction Project *
                </label>
                <SearchableSelect
                  options={projectOptions}
                  value={selectedProjectId}
                  onChange={(val) => setSelectedProjectId(val)}
                  placeholder="Search returning project..."
                  name="projectId"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Material Item *
                  </label>
                  <SearchableSelect
                    options={materialOptions}
                    value={selectedMaterialId}
                    onChange={(val) => setSelectedMaterialId(val)}
                    placeholder="Search material item..."
                    name="materialId"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Returned Quantity *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="quantity"
                    required
                    placeholder="e.g. 15"
                    className="w-full px-3 py-2 text-xs font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Reason for Return
                </label>
                <textarea
                  name="remarks"
                  rows={2}
                  placeholder="e.g. Surplus rebar cuttings returned following deck completion."
                  className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex items-center px-4 py-1.5 text-xs font-semibold rounded-lg text-white bg-purple-600 hover:bg-purple-700 disabled:opacity-50 transition-colors"
                >
                  {isPending ? "Returning..." : "Accept SRV Inward"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function ReconcileStockModal({
  stores,
  materials,
  preselectedMaterialId,
  preselectedStoreId,
  triggerButton,
  isOpen: externalIsOpen,
  onClose: externalOnClose,
}: {
  stores: StoreSummary[];
  materials: MaterialSummary[];
  preselectedMaterialId?: string;
  preselectedStoreId?: string;
  triggerButton?: React.ReactNode;
  isOpen?: boolean;
  onClose?: () => void;
}) {
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const isControlled = externalIsOpen !== undefined;
  const isModalOpen = isControlled ? externalIsOpen : internalIsOpen;

  const handleClose = () => {
    if (isControlled && externalOnClose) {
      externalOnClose();
    } else {
      setInternalIsOpen(false);
    }
  };

  const [selectedMatId, setSelectedMatId] = useState(preselectedMaterialId || (materials[0]?.id ?? ""));
  const [selectedStId, setSelectedStId] = useState(preselectedStoreId || (stores[0]?.id ?? ""));
  const [countedQtyStr, setCountedQtyStr] = useState("");
  const [reason, setReason] = useState("PHYSICAL_AUDIT_ADJUSTMENT");
  const [auditedBy, setAuditedBy] = useState("Chief Inventory Controller / Internal Auditor");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // Sync preselected values if modal reopens
  React.useEffect(() => {
    if (preselectedMaterialId) setSelectedMatId(preselectedMaterialId);
    if (preselectedStoreId) setSelectedStId(preselectedStoreId);
  }, [preselectedMaterialId, preselectedStoreId, isModalOpen]);

  const selectedMaterial = useMemo(
    () => materials.find((m) => m.id === selectedMatId),
    [materials, selectedMatId]
  );

  const selectedStore = useMemo(
    () => stores.find((s) => s.id === selectedStId),
    [stores, selectedStId]
  );

  const bookQuantity = useMemo(() => {
    if (!selectedMaterial?.inventory || !selectedStId) return 0;
    const inv = selectedMaterial.inventory.find((i) => i.store.id === selectedStId);
    return inv ? Number(inv.quantityOnHand) : 0;
  }, [selectedMaterial, selectedStId]);

  const parsedCount = parseFloat(countedQtyStr);
  const hasValidCount = !isNaN(parsedCount) && parsedCount >= 0;
  const variance = hasValidCount ? parsedCount - bookQuantity : 0;

  const materialOptions: SelectOption[] = useMemo(() => {
    return materials.map((m) => {
      const invAtStore = m.inventory?.find((i) => i.store.id === selectedStId);
      const qtyAtStore = invAtStore ? Number(invAtStore.quantityOnHand) : 0;
      const totalQty = m.inventory?.reduce((acc, i) => acc + (i.quantityOnHand || 0), 0) ?? 0;
      return {
        value: m.id,
        label: `[${m.code}] ${m.name}`,
        subLabel: `${m.category} • In Store: ${qtyAtStore} ${m.uom} (Total: ${totalQty})`,
        badge: `${qtyAtStore} ${m.uom}`,
        badgeColor: "emerald" as const,
        data: m,
      };
    });
  }, [materials, selectedStId]);

  const storeOptions: SelectOption[] = useMemo(() => {
    return stores.map((s) => ({
      value: s.id,
      label: s.name,
      subLabel: s.location || "Store Depot",
      badge: "Store",
      badgeColor: "blue" as const,
    }));
  }, [stores]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await reconcileStockBalance(formData);
      if (res.success) {
        setCountedQtyStr("");
        handleClose();
      } else {
        setError(res.message || "Failed to reconcile inventory balance.");
      }
    });
  };

  return (
    <>
      {!isControlled && (
        triggerButton ? (
          <div onClick={() => setInternalIsOpen(true)}>{triggerButton}</div>
        ) : (
          <button
            onClick={() => setInternalIsOpen(true)}
            className="w-full flex items-center gap-3 p-3 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:bg-white dark:hover:bg-slate-800 hover:border-teal-300 dark:hover:border-teal-700 hover:shadow-xs text-left transition-all group cursor-pointer"
          >
            <div className="w-9 h-9 rounded-lg bg-teal-50 dark:bg-teal-950/50 text-teal-600 dark:text-teal-400 border border-teal-100 dark:border-teal-900/60 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Scale className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-xs text-slate-900 dark:text-white truncate">Reconcile Stock (SAV)</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">Physical Count Audit</div>
            </div>
          </button>
        )
      )}

      {isModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-teal-50 dark:bg-teal-900/30 rounded-xl text-teal-600 dark:text-teal-400">
                  <Scale className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Physical Stock Reconciliation (Model 23 / SAV)
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Store Inventory Count Audit & Discrepancy Adjustment
                  </p>
                </div>
              </div>
              <button
                onClick={handleClose}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="my-3 p-3 bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 rounded-xl flex items-center gap-2 text-xs text-red-700 dark:text-red-300">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Target Material SKU
                </label>
                <SearchableSelect
                  options={materialOptions}
                  value={selectedMatId}
                  onChange={(val) => setSelectedMatId(val)}
                  placeholder="Search material SKU to reconcile..."
                  name="materialId"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Storage Depot / Warehouse Yard
                </label>
                <SearchableSelect
                  options={storeOptions}
                  value={selectedStId}
                  onChange={(val) => setSelectedStId(val)}
                  placeholder="Search warehouse store depot..."
                  name="storeId"
                  required
                />
              </div>

              {/* Current Book Stock vs. Physical Count Dual Comparison Card */}
              <div className="p-3.5 bg-gray-50 dark:bg-slate-800/60 rounded-xl border border-gray-200/80 dark:border-slate-700 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-500 dark:text-gray-400 font-medium">
                    Current Book Inventory (On Hand):
                  </span>
                  <span className="font-mono font-bold text-gray-900 dark:text-white text-sm">
                    {bookQuantity.toLocaleString()} {selectedMaterial?.uom}
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Physically Counted Quantity ({selectedMaterial?.uom || "Units"}) *
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    name="countedQuantity"
                    value={countedQtyStr}
                    onChange={(e) => setCountedQtyStr(e.target.value)}
                    required
                    placeholder={`Enter actual physical count (e.g. ${bookQuantity})`}
                    className="w-full px-3 py-2 text-sm font-mono font-bold border border-teal-300 dark:border-teal-700 rounded-lg bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                {hasValidCount && (
                  <div className={`p-2.5 rounded-lg border flex items-center justify-between text-xs ${
                    variance > 0
                      ? "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300"
                      : variance < 0
                      ? "bg-rose-50 dark:bg-rose-950/50 border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-300"
                      : "bg-blue-50 dark:bg-blue-950/50 border-blue-300 dark:border-blue-800 text-blue-800 dark:text-blue-300"
                  }`}>
                    <div className="flex items-center gap-1.5 font-medium">
                      {variance > 0 ? (
                        <>
                          <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          <span>Audit Surplus (ዕቃ ብልጫ):</span>
                        </>
                      ) : variance < 0 ? (
                        <>
                          <TrendingDown className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                          <span>Audit Deficit / Loss (ዕቃ ጉድለት):</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                          <span>Perfect Match (ትክክለኛ ክምችት):</span>
                        </>
                      )}
                    </div>
                    <span className="font-mono font-bold text-sm">
                      {variance > 0 ? `+${variance.toLocaleString()}` : variance.toLocaleString()} {selectedMaterial?.uom}
                    </span>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Reconciliation Classification / Reason *
                </label>
                <select
                  name="reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-teal-500"
                >
                  <option value="EVAPORATION_HANDLING_LOSS">
                    Evaporation & Handling Loss (Statutory Fuel allowance max 0.5% - Gas Oil)
                  </option>
                  <option value="PUNCTURE_CONDEMNATION">
                    Field Puncture / Sidewall Condemnation (Heavy Equipment Fleet Tires)
                  </option>
                  <option value="SITE_SERVICE_REPLACEMENT">
                    Site Service Replacement / Seal Fatigue (Radiator Caps & PM Components)
                  </option>
                  <option value="PHYSICAL_AUDIT_SURPLUS">
                    Physical Audit Surplus (Unrecorded Delivery Intake / Found Stock)
                  </option>
                  <option value="DAMAGED_EXPIRED_SCRAP">
                    Damaged / Expired / Scrap Condemnation (Defective Batch Write-off)
                  </option>
                  <option value="CALIBRATION_DISPENSING_ADJUSTMENT">
                    Fuel Bowser Flowmeter Dispensing Calibration Adjustment
                  </option>
                  <option value="PHYSICAL_AUDIT_ADJUSTMENT">
                    General Periodic Physical Stock Audit Variance
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Audited & Certified By (Name & Staff Code) *
                </label>
                <input
                  type="text"
                  name="auditedBy"
                  value={auditedBy}
                  onChange={(e) => setAuditedBy(e.target.value)}
                  required
                  placeholder="e.g. Chief Fuel Inspector Bekele Worku (OF/AGA/AUD-04)"
                  className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Audit Notes / Reference Vouchers / Dip Chart Details
                </label>
                <textarea
                  name="remarks"
                  rows={2}
                  placeholder="e.g. Physical dip chart calibration verified against bowser meter reading #4412."
                  className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending || !hasValidCount}
                  className="inline-flex items-center px-4 py-1.5 text-xs font-semibold rounded-lg text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-50 transition-colors shadow-xs"
                >
                  {isPending ? "Reconciling..." : "Issue Model 23 Voucher (SAV)"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export interface TransactionDetail {
  id: string;
  voucherType: string;
  voucherNo: string;
  date: string | Date;
  quantity: number;
  unitPrice: number;
  remarks?: string | null;
  status: string;
  material: {
    name: string;
    code: string;
    uom: string;
  };
  store?: {
    name: string;
  } | null;
  destinationStoreId?: string | null;
  project?: {
    code: string;
    name: string;
  } | null;
}

export function ViewInventoryTransactionModal({
  transaction,
}: {
  transaction: TransactionDetail;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const totalValuation = transaction.quantity * transaction.unitPrice;

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="p-1 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg transition-colors cursor-pointer"
        title="View Transaction Dossier"
      >
        <Eye className="w-3.5 h-3.5" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-start pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-gray-900 dark:text-white font-mono">
                      {transaction.voucherNo}
                    </h3>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300">
                      {transaction.voucherType}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 font-mono">
                    {new Date(transaction.date).toLocaleDateString()}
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

            <div className="py-4 space-y-3 text-xs">
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60 space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-500">Material Commodity:</span>
                  <span className="font-bold text-gray-900 dark:text-white">
                    {transaction.material.name} ({transaction.material.code})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Quantity Transacted:</span>
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    {transaction.quantity.toLocaleString()} {transaction.material.uom}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Unit Valuation:</span>
                  <span className="font-mono text-gray-700 dark:text-gray-300">
                    {transaction.unitPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-200 dark:border-slate-700 pt-1.5">
                  <span className="font-semibold text-gray-700 dark:text-gray-300">Total Transaction Value:</span>
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    {totalValuation.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="p-3 rounded-xl border border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/40">
                  <span className="text-[10px] text-gray-400 uppercase font-semibold block">Store / Depot</span>
                  <span className="font-semibold text-gray-900 dark:text-white mt-0.5 block">
                    {transaction.store ? transaction.store.name : "Central Depot"}
                  </span>
                </div>
                <div className="p-3 rounded-xl border border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/40">
                  <span className="text-[10px] text-gray-400 uppercase font-semibold block">Project Allocation</span>
                  <span className="font-semibold text-gray-900 dark:text-white mt-0.5 block">
                    {transaction.project ? `${transaction.project.code} - ${transaction.project.name}` : "Warehouse Stock"}
                  </span>
                </div>
              </div>

              {transaction.remarks && (
                <div className="p-3 rounded-xl border border-gray-100 dark:border-slate-800">
                  <span className="text-[10px] text-gray-400 uppercase font-semibold block mb-1">Remarks & Details</span>
                  <p className="text-gray-700 dark:text-gray-300 leading-relaxed">{transaction.remarks}</p>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-3 border-t border-gray-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-4 py-1.5 text-xs font-semibold rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300"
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

export function EditInventoryTransactionModal({
  transaction,
  projects = [],
}: {
  transaction: TransactionDetail;
  projects?: { id: string; code: string; name: string }[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const formattedDate = typeof transaction.date === "string"
    ? transaction.date.slice(0, 10)
    : new Date(transaction.date).toISOString().slice(0, 10);

  const [quantity, setQuantity] = useState<number | string>(transaction.quantity);
  const [unitPrice, setUnitPrice] = useState<number | string>(transaction.unitPrice);
  const [date, setDate] = useState(formattedDate);
  const [remarks, setRemarks] = useState(transaction.remarks || "");
  const [projectId, setProjectId] = useState<string>(
    transaction.project?.code ? (projects.find(p => p.code === transaction.project?.code)?.id || "") : ""
  );
  const [status, setStatus] = useState(transaction.status);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const formData = new FormData();
    formData.append("id", transaction.id);
    formData.append("quantity", String(quantity));
    formData.append("unitPrice", String(unitPrice));
    formData.append("date", date);
    if (remarks) formData.append("remarks", remarks);
    if (projectId) formData.append("projectId", projectId);
    formData.append("status", status);

    startTransition(async () => {
      const res = await updateInventoryTransaction(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        setError(res.message || "Failed to update transaction.");
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="p-1 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg transition-colors cursor-pointer"
        title="Edit Inventory Transaction"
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
                    Edit Store Voucher
                  </h3>
                  <p className="text-xs text-gray-500 font-mono">
                    {transaction.voucherType} • {transaction.voucherNo}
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
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60">
                <span className="text-gray-500 block text-[11px]">Material Item:</span>
                <span className="font-bold text-gray-900 dark:text-white text-xs block">
                  {transaction.material.name} ({transaction.material.code})
                </span>
                <span className="text-gray-500 block text-[11px] mt-1">Store / Depot:</span>
                <span className="font-semibold text-gray-800 dark:text-gray-200 block">
                  {transaction.store ? transaction.store.name : "Central Depot"}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Quantity ({transaction.material.uom}) *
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
                    Unit Price (ETB)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(e.target.value)}
                    className="w-full text-xs font-mono rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Transaction Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white"
                  >
                    <option value="APPROVED">APPROVED (Authorized)</option>
                    <option value="PENDING">PENDING</option>
                    <option value="DRAFT">DRAFT</option>
                  </select>
                </div>
              </div>

              {projects.length > 0 && (
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Project Allocation
                  </label>
                  <select
                    value={projectId}
                    onChange={(e) => setProjectId(e.target.value)}
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white"
                  >
                    <option value="">Warehouse Stock (Unassigned)</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code} - {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Remarks / Justification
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
                  className="px-3 py-1.5 text-xs font-medium rounded-xl border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-1.5 text-xs font-semibold rounded-xl bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50"
                >
                  {isPending ? "Saving..." : "Save Voucher Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function DeleteInventoryTransactionButton({
  transactionId,
  voucherNo,
  voucherType,
  materialName,
  quantity,
  uom,
}: {
  transactionId: string;
  voucherNo: string;
  voucherType: string;
  materialName: string;
  quantity: number;
  uom: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleDelete = () => {
    setError(null);
    startTransition(async () => {
      const res = await deleteInventoryTransaction(transactionId);
      if (res.success) {
        setIsOpen(false);
      } else {
        setError(res.message || "Failed to delete transaction.");
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="p-1 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg transition-colors cursor-pointer"
        title="Delete Transaction & Reverse Stock"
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
                  Delete Inventory Voucher
                </h3>
                <p className="text-xs text-gray-500 font-mono">
                  {voucherType} • {voucherNo}
                </p>
              </div>
            </div>

            <div className="py-4 space-y-3 text-xs text-gray-600 dark:text-gray-300">
              <p>Are you sure you want to delete this warehouse voucher?</p>

              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60 space-y-1">
                <div className="flex justify-between">
                  <span className="text-gray-500">Material:</span>
                  <span className="font-bold text-gray-900 dark:text-white">{materialName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Voucher Quantity:</span>
                  <span className="font-mono font-bold text-rose-600">{quantity.toLocaleString()} {uom}</span>
                </div>
              </div>

              <div className="p-2.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 rounded-lg text-amber-800 dark:text-amber-200 text-[11px]">
                <strong>Warning:</strong> Deleting this voucher will automatically reverse its stock impact on the warehouse inventory balance. This action cannot be undone and will be logged in the audit trail.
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
                className="px-3 py-1.5 text-xs font-medium rounded-xl border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300"
              >
                Keep Voucher
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isPending}
                className="px-4 py-1.5 text-xs font-semibold rounded-xl bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-50"
              >
                {isPending ? "Reversing & Deleting..." : "Confirm Deletion"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

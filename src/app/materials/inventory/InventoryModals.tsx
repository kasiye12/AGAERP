"use client";

import React, { useState, useTransition, useMemo } from "react";
import {
  receiveGoodsNote,
  receiveGoodsFromPurchaseOrder,
  issueStoreVoucher,
  transferStoreVoucher,
  returnMaterialVoucher,
  reconcileStockBalance,
} from "./actions";
import { GoodsReceivingNoteModal, GRNDetail } from "@/components/common/GoodsReceivingNoteModal";
import { formatETB } from "@/lib/statutoryTaxes";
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
        className="flex flex-col items-center justify-center p-4 bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-900/60 rounded-xl shadow-2xs hover:bg-blue-50/50 dark:hover:bg-blue-950/20 text-blue-700 dark:text-blue-300 transition-all text-center group cursor-pointer"
      >
        <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 mb-2 group-hover:scale-105 transition-transform">
          <ClipboardCheck className="w-5 h-5" />
        </div>
        <span className="font-bold text-xs">Model 19 (GRN from PO)</span>
        <span className="text-[10px] text-gray-400 mt-0.5">Fulfill Purchase Order</span>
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
                <select
                  value={selectedPoId}
                  onChange={(e) => handlePoChange(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-lg border border-blue-300 dark:border-blue-800 bg-white dark:bg-slate-900 text-xs font-mono text-gray-900 dark:text-white"
                >
                  {approvedPurchaseOrders.length === 0 ? (
                    <option value="">No approved purchase orders pending fulfillment</option>
                  ) : (
                    approvedPurchaseOrders.map((po) => (
                      <option key={po.id} value={po.id}>
                        {po.poNumber} • {po.supplierName} ({po.projectName}) [{po.status}]
                      </option>
                    ))
                  )}
                </select>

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
                  <select
                    value={storeId}
                    onChange={(e) => setStoreId(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-gray-900 dark:text-white"
                  >
                    {stores.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} {s.location ? `(${s.location})` : ""}
                      </option>
                    ))}
                  </select>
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
        className="flex flex-col items-center justify-center p-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl shadow-2xs hover:bg-emerald-50/50 dark:hover:bg-emerald-950/20 text-emerald-700 dark:text-emerald-300 transition-all text-center group cursor-pointer"
      >
        <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400 mb-2 group-hover:scale-105 transition-transform">
          <Upload className="w-5 h-5" />
        </div>
        <span className="font-bold text-xs">Receive Goods (GRN)</span>
        <span className="text-[10px] text-gray-400 mt-0.5">Supplier Intake to Store</span>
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
                <select
                  name="storeId"
                  required
                  className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 font-semibold"
                >
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.location || "Depot"})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Material Item *
                </label>
                <select
                  name="materialId"
                  required
                  className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 font-semibold"
                >
                  {materials.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.code} - {m.name} ({m.uom})
                    </option>
                  ))}
                </select>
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
        className="flex flex-col items-center justify-center p-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl shadow-2xs hover:bg-rose-50/50 dark:hover:bg-rose-950/20 text-rose-700 dark:text-rose-300 transition-all text-center group cursor-pointer"
      >
        <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-900/40 text-rose-600 dark:text-rose-400 mb-2 group-hover:scale-105 transition-transform">
          <Download className="w-5 h-5" />
        </div>
        <span className="font-bold text-xs">Issue Material (SIV)</span>
        <span className="text-[10px] text-gray-400 mt-0.5">Outward Disbursement to Site</span>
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
                <select
                  name="storeId"
                  required
                  className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-rose-500 font-semibold"
                >
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Destination Construction Project *
                </label>
                <select
                  name="projectId"
                  required
                  className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-rose-500 font-semibold"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} - {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Material Item *
                  </label>
                  <select
                    name="materialId"
                    required
                    className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-rose-500"
                  >
                    {materials.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.code} - {m.name} ({m.uom})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Quantity to Issue *
                  </label>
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
        className="flex flex-col items-center justify-center p-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl shadow-2xs hover:bg-blue-50/50 dark:hover:bg-blue-950/20 text-blue-700 dark:text-blue-300 transition-all text-center group cursor-pointer"
      >
        <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 mb-2 group-hover:scale-105 transition-transform">
          <ArrowRightLeft className="w-5 h-5" />
        </div>
        <span className="font-bold text-xs">Store Transfer (ISTV)</span>
        <span className="text-[10px] text-gray-400 mt-0.5">Inter-Warehouse Movement</span>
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
                  <select
                    name="sourceStoreId"
                    required
                    className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-semibold"
                  >
                    {stores.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Destination Store (To) *
                  </label>
                  <select
                    name="destinationStoreId"
                    required
                    className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-semibold"
                  >
                    {stores.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Material Item *
                  </label>
                  <select
                    name="materialId"
                    required
                    className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-semibold"
                  >
                    {materials.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.code} - {m.name} ({m.uom})
                      </option>
                    ))}
                  </select>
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
        className="flex flex-col items-center justify-center p-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl shadow-2xs hover:bg-purple-50/50 dark:hover:bg-purple-950/20 text-purple-700 dark:text-purple-300 transition-all text-center group cursor-pointer"
      >
        <div className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-900/40 text-purple-600 dark:text-purple-400 mb-2 group-hover:scale-105 transition-transform">
          <Package className="w-5 h-5" />
        </div>
        <span className="font-bold text-xs">Return Material (SRV)</span>
        <span className="text-[10px] text-gray-400 mt-0.5">Site Surplus Inward Return</span>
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
                <select
                  name="storeId"
                  required
                  className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 font-semibold"
                >
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Returning Construction Project *
                </label>
                <select
                  name="projectId"
                  required
                  className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 font-semibold"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} - {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Material Item *
                  </label>
                  <select
                    name="materialId"
                    required
                    className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500"
                  >
                    {materials.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.code} - {m.name} ({m.uom})
                      </option>
                    ))}
                  </select>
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
            className="flex flex-col items-center justify-center p-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl shadow-2xs hover:bg-teal-50/50 dark:hover:bg-teal-950/20 text-teal-700 dark:text-teal-300 transition-all text-center group cursor-pointer"
          >
            <div className="p-2.5 rounded-xl bg-teal-50 dark:bg-teal-900/40 text-teal-600 dark:text-teal-400 mb-2 group-hover:scale-105 transition-transform">
              <Scale className="w-5 h-5" />
            </div>
            <span className="font-bold text-xs">Reconcile Stock (SAV)</span>
            <span className="text-[10px] text-gray-400 mt-0.5">Physical Stock-Taking Audit</span>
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
                <select
                  name="materialId"
                  value={selectedMatId}
                  onChange={(e) => setSelectedMatId(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-teal-500"
                >
                  {materials.map((m) => (
                    <option key={m.id} value={m.id}>
                      [{m.code}] {m.name} ({m.category} - {m.uom})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Storage Depot / Warehouse Yard
                </label>
                <select
                  name="storeId"
                  value={selectedStId}
                  onChange={(e) => setSelectedStId(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-teal-500"
                >
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} {s.location ? `(${s.location})` : ""}
                    </option>
                  ))}
                </select>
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
                  placeholder="e.g. Chief Fuel Inspector Bekele Worku (TNT/AUD-04)"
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

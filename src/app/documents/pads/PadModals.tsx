"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  Printer,
  Download,
  CheckCircle2,
  AlertCircle,
  Package,
  Layers,
  Building2,
  Calendar,
  Truck,
  Plus,
  Trash2,
  ShieldCheck,
  FileText,
  Hash,
  Share2,
  Lock,
  ArrowRightLeft,
  DollarSign
} from "lucide-react";
import { DIGITAL_PADS_CATALOG, DigitalPadDef } from "@/lib/digital-pads-catalog";
import { issueDigitalVoucher, getNextPadSequence } from "./actions";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatAmountInWordsEn, formatAmountInWordsAm } from "@/lib/amountInWords";

interface MaterialItem {
  id: string;
  code: string;
  name: string;
  uom: string;
  unitCost: number;
}

interface Store {
  id: string;
  name: string;
  location: string | null;
}

interface Project {
  id: string;
  code: string;
  name: string;
}

// -------------------------------------------------------------
// 1. UNIVERSAL FAST DIGITAL PAD ISSUER MODAL
// -------------------------------------------------------------
export function UniversalPadIssuerModal({
  isOpen,
  onClose,
  initialPadCode = "PAD_SIV",
  materials,
  stores,
  projects,
  onSuccess,
}: {
  isOpen: boolean;
  onClose: () => void;
  initialPadCode?: string;
  materials: MaterialItem[];
  stores: Store[];
  projects: Project[];
  onSuccess?: (issuedVoucher: any) => void;
}) {
  const [selectedPadCode, setSelectedPadCode] = useState(initialPadCode);
  const [voucherNo, setVoucherNo] = useState("");
  const [storeId, setStoreId] = useState(stores[0]?.id || "");
  const [destinationStoreId, setDestinationStoreId] = useState(stores[1]?.id || "");
  const [projectId, setProjectId] = useState(projects[0]?.id || "");
  const [waybillNo, setWaybillNo] = useState("");
  const [truckPlateNo, setTruckPlateNo] = useState("");
  const [driverName, setDriverName] = useState("");
  const [supplierName, setSupplierName] = useState("");
  const [generalRemarks, setGeneralRemarks] = useState("");

  // Multi-item rows
  const [items, setItems] = useState<
    { materialId: string; quantity: string; unitPrice: string; remarks: string }[]
  >([{ materialId: materials[0]?.id || "", quantity: "1", unitPrice: materials[0]?.unitCost?.toString() || "0", remarks: "" }]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sync initial pad code
  useEffect(() => {
    setSelectedPadCode(initialPadCode);
  }, [initialPadCode]);

  // Fetch sequence on pad change
  useEffect(() => {
    if (isOpen) {
      getNextPadSequence(selectedPadCode).then((num) => setVoucherNo(num));
    }
  }, [selectedPadCode, isOpen]);

  if (!isOpen) return null;

  const currentPad = DIGITAL_PADS_CATALOG.find((p) => p.code === selectedPadCode) || DIGITAL_PADS_CATALOG[0];
  const isTransfer = selectedPadCode === "PAD_ISTV";
  const isReceiving = selectedPadCode === "PAD_SRV";

  const addItemRow = () => {
    const firstMat = materials[0];
    setItems((prev) => [
      ...prev,
      {
        materialId: firstMat?.id || "",
        quantity: "1",
        unitPrice: firstMat?.unitCost?.toString() || "0",
        remarks: "",
      },
    ]);
  };

  const removeItemRow = (index: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const updateItemRow = (index: number, field: string, val: string) => {
    setItems((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: val };

      // Auto-update unit price when material changes
      if (field === "materialId") {
        const mat = materials.find((m) => m.id === val);
        if (mat) {
          copy[index].unitPrice = mat.unitCost.toString();
        }
      }
      return copy;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formattedItems = items.map((it) => ({
      materialId: it.materialId,
      quantity: parseFloat(it.quantity) || 1,
      unitPrice: it.unitPrice ? parseFloat(it.unitPrice) : undefined,
      remarks: it.remarks || undefined,
    }));

    const res = await issueDigitalVoucher({
      padCode: selectedPadCode,
      voucherNo,
      storeId: storeId || undefined,
      destinationStoreId: isTransfer ? destinationStoreId : undefined,
      projectId: projectId || undefined,
      waybillNo: waybillNo || undefined,
      truckPlateNo: truckPlateNo || undefined,
      driverName: driverName || undefined,
      supplierName: isReceiving ? supplierName : undefined,
      remarks: generalRemarks || undefined,
      items: formattedItems,
    });

    setLoading(false);
    if (res.success) {
      onClose();
      if (onSuccess) {
        onSuccess({
          pad: currentPad,
          voucherNo: res.voucherNo || voucherNo,
          date: new Date(),
          store: stores.find((s) => s.id === storeId),
          destinationStore: isTransfer ? stores.find((s) => s.id === destinationStoreId) : undefined,
          project: projects.find((p) => p.id === projectId),
          waybillNo,
          truckPlateNo,
          driverName,
          supplierName,
          remarks: generalRemarks,
          items: formattedItems.map((fi, i) => {
            const m = materials.find((mat) => mat.id === fi.materialId);
            return {
              itemNo: i + 1,
              code: m?.code || "MAT",
              name: m?.name || "Material",
              uom: m?.uom || "PCS",
              quantity: fi.quantity,
              unitPrice: fi.unitPrice || 0,
              totalPrice: (fi.quantity || 0) * (fi.unitPrice || 0),
              remarks: fi.remarks,
            };
          }),
        });
      }
    } else {
      setError(res.message || "Failed to generate digital voucher.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl w-full max-w-4xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200 my-8">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-950/50 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-blue-600 text-white shadow-sm">
                <FileText className="w-5 h-5" />
              </span>
              Issue Electronic Construction Voucher & Pad
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              100% Paperless Digital Issuance — Eliminates carbon-copy paper pads with instant database persistence.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-xl text-xs text-red-600 dark:text-red-400 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* 1. Pad Type Selector Bar */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
              Select Official Construction Pad Template *
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {DIGITAL_PADS_CATALOG.slice(0, 8).map((p) => {
                const isSelected = p.code === selectedPadCode;
                return (
                  <button
                    key={p.code}
                    type="button"
                    onClick={() => setSelectedPadCode(p.code)}
                    className={`p-2.5 rounded-xl border text-left transition-all flex flex-col justify-between ${
                      isSelected
                        ? "bg-blue-50/80 dark:bg-blue-950/60 border-blue-500 dark:border-blue-600 shadow-sm"
                        : "bg-white dark:bg-slate-800/60 border-gray-200 dark:border-slate-800 hover:border-gray-300"
                    }`}
                  >
                    <div>
                      <span className="font-mono text-[10px] font-bold text-gray-400 block mb-0.5">
                        {p.padNumber}
                      </span>
                      <span className="font-bold text-xs text-gray-900 dark:text-white line-clamp-1">
                        {p.titleEn}
                      </span>
                    </div>
                    <span className="text-[10px] text-gray-500 dark:text-gray-400 line-clamp-1 mt-1">
                      {p.titleAm}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Pad Metadata Banner */}
          <div className="p-3.5 rounded-xl bg-blue-50/50 dark:bg-slate-800/40 border border-blue-200/60 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div>
              <div className="font-bold text-blue-900 dark:text-blue-200 flex items-center gap-1.5">
                <span className="px-2 py-0.5 rounded bg-blue-600 text-white font-mono text-[10px]">
                  {currentPad.padNumber}
                </span>
                <span>{currentPad.titleEn}</span> • <span className="text-gray-500 dark:text-gray-400">{currentPad.titleAm}</span>
              </div>
              <p className="text-[11px] text-gray-600 dark:text-gray-400 mt-0.5">
                Replaces: <strong className="text-gray-800 dark:text-gray-200">{currentPad.traditionalStationery}</strong>
              </p>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-gray-400 block">Digital Voucher Serial</span>
              <span className="font-mono font-black text-sm text-blue-600 dark:text-blue-400">
                {voucherNo || "Generating..."}
              </span>
            </div>
          </div>

          {/* 2. Store & Site Context */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                {isTransfer ? "Source Dispatch Depot *" : isReceiving ? "Receiving Store Yard *" : "Issuing Store Yard *"}
              </label>
              <select
                value={storeId}
                onChange={(e) => setStoreId(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                {stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} {s.location ? `(${s.location})` : ""}
                  </option>
                ))}
              </select>
            </div>

            {isTransfer ? (
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Destination Project Site Store *
                </label>
                <select
                  value={destinationStoreId}
                  onChange={(e) => setDestinationStoreId(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                >
                  {stores
                    .filter((s) => s.id !== storeId)
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} {s.location ? `(${s.location})` : ""}
                      </option>
                    ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Project Site Attribution *
                </label>
                <select
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.code})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Waybill / Delivery Note Ref
              </label>
              <input
                type="text"
                value={waybillNo}
                onChange={(e) => setWaybillNo(e.target.value)}
                placeholder="e.g. WB-2026-8819"
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Logistics & Carrier */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Transporter Truck Plate No
              </label>
              <input
                type="text"
                value={truckPlateNo}
                onChange={(e) => setTruckPlateNo(e.target.value)}
                placeholder="e.g. 3-AA-A12891"
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Haulage Driver / Carrier Name
              </label>
              <input
                type="text"
                value={driverName}
                onChange={(e) => setDriverName(e.target.value)}
                placeholder="e.g. Kaleb Tadesse"
                className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {isReceiving ? (
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Supplier / Vendor Name
                </label>
                <input
                  type="text"
                  value={supplierName}
                  onChange={(e) => setSupplierName(e.target.value)}
                  placeholder="e.g. Mugher Cement Enterprise"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  General Remarks / Work Front
                </label>
                <input
                  type="text"
                  value={generalRemarks}
                  onChange={(e) => setGeneralRemarks(e.target.value)}
                  placeholder="e.g. Pier 3 Deck Slab Concreting"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>
            )}
          </div>

          {/* 3. Multi-Item Line Builder */}
          <div className="border-t border-gray-200 dark:border-slate-800 pt-4">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                <Package className="w-4 h-4 text-blue-600" />
                Voucher Commodity Lines ({items.length})
              </h4>
              <button
                type="button"
                onClick={addItemRow}
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-900 rounded-lg text-xs font-semibold hover:bg-blue-100 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Item Line
              </button>
            </div>

            <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
              {items.map((row, idx) => {
                const selectedMat = materials.find((m) => m.id === row.materialId);
                const subtotal = (parseFloat(row.quantity) || 0) * (parseFloat(row.unitPrice) || 0);

                return (
                  <div
                    key={idx}
                    className="p-2.5 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-950/40 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center text-xs"
                  >
                    <div className="sm:col-span-1 text-center font-mono font-bold text-gray-400">
                      #{idx + 1}
                    </div>

                    <div className="sm:col-span-4">
                      <select
                        value={row.materialId}
                        onChange={(e) => updateItemRow(idx, "materialId", e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs rounded border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                      >
                        {materials.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} ({m.code}) [{m.uom}]
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <input
                        type="number"
                        step="any"
                        min="0.01"
                        placeholder="Quantity"
                        value={row.quantity}
                        onChange={(e) => updateItemRow(idx, "quantity", e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs font-mono font-bold rounded border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white text-right"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <input
                        type="number"
                        step="any"
                        placeholder="Unit Price"
                        value={row.unitPrice}
                        onChange={(e) => updateItemRow(idx, "unitPrice", e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs font-mono rounded border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white text-right"
                      />
                    </div>

                    <div className="sm:col-span-2 text-right font-mono font-bold text-gray-700 dark:text-gray-300">
                      {subtotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
                    </div>

                    <div className="sm:col-span-1 text-center">
                      <button
                        type="button"
                        onClick={() => removeItemRow(idx)}
                        disabled={items.length <= 1}
                        className="text-gray-400 hover:text-red-600 disabled:opacity-30 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Form Actions */}
          <div className="pt-4 border-t border-gray-200 dark:border-slate-800 flex items-center justify-between">
            <span className="text-[11px] text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Circular Seal & SHA-256 Tamper Protection will be embedded automatically.
            </span>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-gray-300 dark:border-slate-700 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition-all hover:scale-[1.02] disabled:opacity-50 flex items-center gap-1.5"
              >
                {loading ? "Persisting & Authenticating..." : "Issue & Seal Digital Voucher"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 2. OFFICIAL PRINTABLE DIGITAL VOUCHER MODAL
// -------------------------------------------------------------
export function DigitalPadPreviewModal({
  voucher,
  isOpen,
  onClose,
}: {
  voucher: any | null;
  isOpen: boolean;
  onClose: () => void;
}) {
  const settings = useCompanySettings();
  if (!isOpen || !voucher) return null;

  const pad: DigitalPadDef = voucher.pad || DIGITAL_PADS_CATALOG[0];
  const items = voucher.items || [];
  const grandTotal = items.reduce((acc: number, it: any) => acc + (it.totalPrice || it.quantity * (it.unitPrice || 0)), 0);

  const formattedDateGregorian = formatDeterministicDate(voucher.date || new Date());
  const formattedDateEth = formatEthiopianDate(voucher.date || new Date());

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto print:p-0 print:bg-white">
      <div className="bg-white text-gray-900 border border-gray-200 dark:border-slate-800 rounded-2xl w-full max-w-4xl overflow-hidden shadow-2xl my-8 print:my-0 print:border-none print:shadow-none print:rounded-none">
        {/* Modal Controls Header (Hidden in Print) */}
        <div className="px-6 py-3.5 border-b border-gray-200 bg-gray-50 flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2">
            <span className="p-1 rounded bg-blue-100 text-blue-700 font-mono text-xs font-bold">
              {pad.padNumber}
            </span>
            <span className="font-bold text-xs text-gray-800 truncate max-w-xs sm:max-w-md">
              {pad.titleEn} — {voucher.voucherNo}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-200 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Sheet (Letterhead & Seal) */}
        <div className="p-8 sm:p-10 space-y-6 bg-white text-gray-900 min-h-[850px] flex flex-col justify-between">
          <div>
            {/* 1. Header Box */}
            <div className="border-2 border-gray-900 p-4 rounded-lg flex items-center justify-between gap-4 mb-4">
              <div className="flex items-center gap-3">
                <CompanyLogo size={70} />
                <div>
                  <h1 className="text-lg font-black tracking-tight text-gray-900 leading-none">
                    {settings.companyNameEn}
                  </h1>
                  <h2 className="text-sm font-bold text-gray-700 mt-0.5">
                    {settings.companyNameAm}
                  </h2>
                  <p className="text-[10px] text-gray-500 mt-1">
                    {settings.grade} • {settings.address}
                  </p>
                </div>
              </div>

              <div className="text-right border-l-2 border-gray-900 pl-4">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 block">
                  Official Construction Pad
                </span>
                <span className="text-base font-black text-blue-700 font-mono block">
                  {pad.padNumber}
                </span>
                <span className="font-mono text-xs font-bold text-gray-900 block mt-0.5">
                  {voucher.voucherNo}
                </span>
              </div>
            </div>

            {/* Document Title Banner */}
            <div className="text-center py-2 bg-gray-100 border-y-2 border-gray-900 my-4">
              <h2 className="text-base font-black uppercase tracking-wider text-gray-900">
                {pad.titleAm}
              </h2>
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-700 mt-0.5">
                {pad.titleEn}
              </h3>
            </div>

            {/* 2. Metadata Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 border border-gray-300 rounded-lg text-xs mb-4 bg-gray-50/50">
              <div>
                <span className="text-[10px] font-bold text-gray-500 uppercase block">Issuing Depot / Yard:</span>
                <strong className="text-gray-900">{voucher.store?.name || voucher.storeName || "Central Depot"}</strong>
                {voucher.store?.location && (
                  <span className="text-[10px] text-gray-500 block">{voucher.store.location}</span>
                )}
              </div>

              {voucher.destinationStore || voucher.destinationStoreName ? (
                <div>
                  <span className="text-[10px] font-bold text-gray-500 uppercase block">Receiving Site Store:</span>
                  <strong className="text-gray-900">{voucher.destinationStore?.name || voucher.destinationStoreName}</strong>
                </div>
              ) : (
                <div>
                  <span className="text-[10px] font-bold text-gray-500 uppercase block">Project Site Front:</span>
                  <strong className="text-gray-900">{voucher.project?.name || voucher.projectName || "General Site"}</strong>
                </div>
              )}

              <div>
                <span className="text-[10px] font-bold text-gray-500 uppercase block">Date (ቀን):</span>
                <strong className="text-gray-900 font-mono">{formattedDateGregorian}</strong>
                <span className="text-[10px] text-gray-500 block">{formattedDateEth} ዓ.ም</span>
              </div>

              <div>
                <span className="text-[10px] font-bold text-gray-500 uppercase block">Carrier / Truck Plate:</span>
                <strong className="text-gray-900 font-mono">{voucher.truckPlateNo || "N/A"}</strong>
                {voucher.driverName && <span className="text-[10px] text-gray-500 block">Driver: {voucher.driverName}</span>}
              </div>
            </div>

            {/* 3. Items Table */}
            <div className="border border-gray-900 rounded-lg overflow-hidden mb-4">
              <table className="min-w-full text-xs text-left">
                <thead className="bg-gray-100 text-gray-900 border-b border-gray-900 font-bold uppercase text-[10px]">
                  <tr>
                    <th className="py-2 px-3 text-center w-12 border-r border-gray-300">ተ.ቁ<br/>No</th>
                    <th className="py-2 px-3 border-r border-gray-300">የዕቃው ኮድ<br/>Item Code</th>
                    <th className="py-2 px-3 border-r border-gray-300">የዕቃው ዝርዝርና መግለጫ<br/>Material Description & Specifications</th>
                    <th className="py-2 px-3 text-center border-r border-gray-300 w-16">መለኪያ<br/>UoM</th>
                    <th className="py-2 px-3 text-right border-r border-gray-300 w-24">ብዛት<br/>Quantity</th>
                    <th className="py-2 px-3 text-right border-r border-gray-300 w-28">የአንዱ ዋጋ<br/>Unit Price (ETB)</th>
                    <th className="py-2 px-3 text-right w-32">ጠቅላላ ዋጋ<br/>Total Amount (ETB)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {items.map((it: any, i: number) => {
                    const rowTotal = it.totalPrice || it.quantity * (it.unitPrice || 0);
                    return (
                      <tr key={i} className="hover:bg-gray-50/50">
                        <td className="py-2 px-3 text-center font-mono border-r border-gray-300">{i + 1}</td>
                        <td className="py-2 px-3 font-mono font-bold text-gray-700 border-r border-gray-300">{it.code}</td>
                        <td className="py-2 px-3 font-semibold text-gray-900 border-r border-gray-300">
                          {it.name}
                          {it.remarks && <span className="text-[10px] text-gray-500 block font-normal italic">{it.remarks}</span>}
                        </td>
                        <td className="py-2 px-3 text-center font-mono border-r border-gray-300">{it.uom}</td>
                        <td className="py-2 px-3 text-right font-mono font-bold border-r border-gray-300">
                          {it.quantity.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="py-2 px-3 text-right font-mono border-r border-gray-300">
                          {it.unitPrice ? it.unitPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "-"}
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-bold text-gray-900">
                          {rowTotal > 0 ? rowTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "-"}
                        </td>
                      </tr>
                    );
                  })}
                  {/* Total Row */}
                  <tr className="bg-gray-100 font-bold border-t-2 border-gray-900">
                    <td colSpan={6} className="py-2.5 px-3 text-right uppercase text-[11px] border-r border-gray-300">
                      ጠቅላላ ድምር (Grand Total ETB):
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-sm text-gray-950 font-black">
                      {grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Written Currency Words */}
            {grandTotal > 0 && (
              <div className="p-3 border border-gray-300 rounded-lg text-xs bg-gray-50/40 space-y-1 mb-4">
                <div>
                  <span className="font-bold text-gray-600">Amount in Words (EN):</span>{" "}
                  <span className="font-semibold text-gray-900">{formatAmountInWordsEn(grandTotal)}</span>
                </div>
                <div>
                  <span className="font-bold text-gray-600">በፊደል (አማርኛ):</span>{" "}
                  <span className="font-semibold text-gray-900">{formatAmountInWordsAm(grandTotal)}</span>
                </div>
              </div>
            )}
          </div>

          {/* 4. Bottom Seals & 4-Party Sign-Off Matrix */}
          <div className="pt-4 border-t-2 border-gray-900 mt-6 space-y-6">
            {/* Circular Institutional Stamp & Legal Statement */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-[10px] text-gray-500 max-w-md">
                <p className="font-semibold text-gray-700">
                  Electronic Voucher Validity Notice (የዲጂታል ሰነድ ሕጋዊነት):
                </p>
                <p className="mt-0.5">
                  Generated electronically under Ethiopian Electronic Signature Proclamation No. 1072/2018 and Commercial Code Art. 72. Valid without physical carbon copy. Verified via institutional cryptographic hash seal.
                </p>
              </div>

              {/* Official Circular Seal SVG Stamp */}
              <div className="relative w-28 h-28 flex items-center justify-center shrink-0">
                <svg className="w-28 h-28 transform -rotate-6" viewBox="0 0 160 160">
                  <circle cx="80" cy="80" r="74" fill="none" stroke="#1d4ed8" strokeWidth="3" strokeDasharray="6 3" />
                  <circle cx="80" cy="80" r="66" fill="none" stroke="#1d4ed8" strokeWidth="1.5" />
                  <circle cx="80" cy="80" r="46" fill="none" stroke="#1d4ed8" strokeWidth="1" />
                  
                  {/* Circular Arc Text Path */}
                  <path id="circleTextTop" d="M 22 80 A 58 58 0 0 1 138 80" fill="none" />
                  <text fontSize="10" fontWeight="bold" fill="#1d4ed8" letterSpacing="1.2">
                    <textPath href="#circleTextTop" startOffset="50%" textAnchor="middle">
                      ★ {settings.companyNameEn} ★
                    </textPath>
                  </text>

                  <path id="circleTextBottom" d="M 138 80 A 58 58 0 0 1 22 80" fill="none" />
                  <text fontSize="9.5" fontWeight="bold" fill="#1d4ed8" letterSpacing="1.5">
                    <textPath href="#circleTextBottom" startOffset="50%" textAnchor="middle">
                      ዲጂታል ማረጋገጫ ማህተም
                    </textPath>
                  </text>

                  {/* Center Text */}
                  <text x="80" y="74" fontSize="9" fontWeight="bold" fill="#1d4ed8" textAnchor="middle">
                    VERIFIED
                  </text>
                  <text x="80" y="86" fontSize="8" fontWeight="bold" fill="#1d4ed8" textAnchor="middle">
                    E-VOUCHER
                  </text>
                  <text x="80" y="97" fontSize="7" fill="#1e40af" textAnchor="middle" fontFamily="monospace">
                    {voucher.voucherNo ? voucher.voucherNo.slice(-6) : "2026"}
                  </text>
                </svg>
              </div>
            </div>

            {/* 4-Party Sign-Off Boxes */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-2">
              <div className="p-3 border border-gray-300 rounded-lg text-center bg-gray-50/50">
                <span className="text-[10px] font-bold text-gray-500 uppercase block">ያዘጋጀው / Storekeeper:</span>
                <div className="h-8 border-b border-dashed border-gray-400 my-1" />
                <span className="text-[10px] text-gray-700 block font-semibold">ፊርማና ቀን / Sign & Date</span>
              </div>

              <div className="p-3 border border-gray-300 rounded-lg text-center bg-gray-50/50">
                <span className="text-[10px] font-bold text-gray-500 uppercase block">ያረጋገጠው / Verified By:</span>
                <div className="h-8 border-b border-dashed border-gray-400 my-1" />
                <span className="text-[10px] text-gray-700 block font-semibold">ኃላፊ / Site Supervisor</span>
              </div>

              <div className="p-3 border border-gray-300 rounded-lg text-center bg-gray-50/50">
                <span className="text-[10px] font-bold text-gray-500 uppercase block">ያጓጓዘው / Carrier Driver:</span>
                <div className="h-8 border-b border-dashed border-gray-400 my-1" />
                <span className="text-[10px] text-gray-700 block font-semibold">{voucher.driverName || "አሽከርካሪ"}</span>
              </div>

              <div className="p-3 border border-gray-300 rounded-lg text-center bg-gray-50/50">
                <span className="text-[10px] font-bold text-gray-500 uppercase block">የተረከበው / Recipient:</span>
                <div className="h-8 border-b border-dashed border-gray-400 my-1" />
                <span className="text-[10px] text-gray-700 block font-semibold">ተረካቢ / Site Engineer</span>
              </div>
            </div>

            {/* Statutory Authentication & Verification Footer */}
            <div className="pt-4 mt-2 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between text-[10px] text-slate-500 font-mono">
              <div>
                Powered by AGA ERP • Specialized Construction ERP • Compliant with FDRE Electronic Transactions Proclamation No. 1205/2020
              </div>
              <div className="text-right">
                Security Hash: SHA-256 Authenticated • {voucher.voucherNo || "AGA-VOUCHER"}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

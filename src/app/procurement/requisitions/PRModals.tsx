"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  createPurchaseRequisition,
  updatePurchaseRequisition,
  deletePurchaseRequisition,
  approvePurchaseRequisition,
  rejectPurchaseRequisition,
} from "./actions";
import { SearchableSelect, SelectOption } from "@/components/common/SearchableSelect";
import { formatETB } from "@/lib/statutoryTaxes";
import { Eye, Edit3, Trash2, Printer, X, AlertTriangle, CheckCircle, Package } from "lucide-react";

interface MaterialItemOpt {
  id: string;
  name: string;
  code: string;
  uom: string;
  unitCost?: number | null;
}

interface ProjectOpt {
  id: string;
  name: string;
  code: string;
}

interface MaterialRequestOpt {
  id: string;
  requestNo: string;
  projectId: string | null;
  items: Array<{
    materialId: string;
    quantity: number;
    materialName: string;
    materialCode: string;
    uom: string;
  }>;
}

interface NewPRModalProps {
  isOpen: boolean;
  onClose: () => void;
  materials: MaterialItemOpt[];
  projects: ProjectOpt[];
  approvedMaterialRequests: MaterialRequestOpt[];
  preselectedMrId?: string | null;
}

export function NewPRModal({
  isOpen,
  onClose,
  materials,
  projects,
  approvedMaterialRequests,
  preselectedMrId,
}: NewPRModalProps) {
  const [selectedMrId, setSelectedMrId] = useState<string>(preselectedMrId || "");
  const [projectId, setProjectId] = useState<string>("");
  const [lines, setLines] = useState<Array<{
    materialId: string;
    quantityRequested: number;
    estimatedUnitPrice: number;
    specifications: string;
  }>>([
    {
      materialId: materials[0]?.id || "",
      quantityRequested: 10,
      estimatedUnitPrice: materials[0]?.unitCost ? Number(materials[0].unitCost) : 100,
      specifications: "",
    },
  ]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mrOptions: SelectOption[] = useMemo(
    () => [
      {
        value: "",
        label: "-- Direct Purchase (No Upstream MR) --",
        subLabel: "Direct Purchase Requisition",
        badge: "Direct",
        badgeColor: "blue" as const,
      },
      ...approvedMaterialRequests.map((mr) => ({
        value: mr.id,
        label: mr.requestNo,
        subLabel: `${mr.items.length} item(s) requested`,
        badge: "MR Approved",
        badgeColor: "emerald" as const,
      })),
    ],
    [approvedMaterialRequests]
  );

  const projectOptions: SelectOption[] = useMemo(
    () => [
      {
        value: "",
        label: "Head Office / General Reserve",
        subLabel: "Central Depot Buffer",
        badge: "Corporate",
        badgeColor: "purple" as const,
      },
      ...projects.map((p) => ({
        value: p.id,
        label: p.name,
        subLabel: p.code,
        badge: "Site",
        badgeColor: "blue" as const,
      })),
    ],
    [projects]
  );

  const materialSelectOptions: SelectOption[] = useMemo(
    () =>
      materials.map((m) => ({
        value: m.id,
        label: m.name,
        subLabel: m.code + (m.unitCost ? ` • Est: ${Number(m.unitCost).toFixed(2)} ETB` : ""),
        badge: m.uom,
        badgeColor: "emerald" as const,
      })),
    [materials]
  );

  if (!isOpen) return null;

  function handleSelectMR(mrId: string) {
    setSelectedMrId(mrId);
    if (!mrId) return;

    const mr = approvedMaterialRequests.find((m) => m.id === mrId);
    if (mr) {
      if (mr.projectId) setProjectId(mr.projectId);
      if (mr.items && mr.items.length > 0) {
        setLines(
          mr.items.map((it) => {
            const mat = materials.find((m) => m.id === it.materialId);
            return {
              materialId: it.materialId,
              quantityRequested: Number(it.quantity),
              estimatedUnitPrice: mat?.unitCost ? Number(mat.unitCost) : 150,
              specifications: `From approved Store Requisition ${mr.requestNo}`,
            };
          })
        );
      }
    }
  }

  function addLine() {
    setLines([
      ...lines,
      {
        materialId: materials[0]?.id || "",
        quantityRequested: 1,
        estimatedUnitPrice: materials[0]?.unitCost ? Number(materials[0].unitCost) : 0,
        specifications: "",
      },
    ]);
  }

  function removeLine(idx: number) {
    if (lines.length > 1) {
      setLines(lines.filter((_, i) => i !== idx));
    }
  }

  function updateLine(idx: number, field: string, val: any) {
    const updated = [...lines];
    (updated[idx] as any)[field] = val;
    setLines(updated);
  }

  const grandEstimatedTotal = lines.reduce(
    (sum, l) => sum + (Number(l.quantityRequested) || 0) * (Number(l.estimatedUnitPrice) || 0),
    0
  );

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    formData.append("materialRequestId", selectedMrId);
    formData.append("projectId", projectId);
    formData.append("itemsJson", JSON.stringify(lines));

    const res = await createPurchaseRequisition(formData);
    setLoading(false);

    if (res.success) {
      onClose();
    } else {
      setError(res.message || "Failed to create purchase requisition.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        <div className="px-6 py-5 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20">📋</span>
              Create Purchase Requisition (PR - የዕቃ ግዥ መጠየቂያ)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Initiate requisition from approved store shortage (MR/SR) or new project requirement
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white transition-colors p-1 rounded-lg hover:bg-slate-800"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-xs text-rose-400">
              {error}
            </div>
          )}

          {/* Upstream Linkage Selector */}
          <div className="p-3.5 bg-blue-500/5 border border-blue-500/20 rounded-xl">
            <label className="block text-xs font-semibold text-blue-300 mb-1">
              Select Approved Material Request / Store Requisition (MR/SR)
            </label>
            <p className="text-[11px] text-slate-400 mb-2">
              Auto-fills project and items requested by site engineer when store has insufficient inventory.
            </p>
            <SearchableSelect
              options={mrOptions}
              value={selectedMrId}
              onChange={(val) => handleSelectMR(val)}
              placeholder="Select or search approved MR/SR..."
              className="w-full"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Project Site (የሥራ ቦታ / ሳይት)
              </label>
              <SearchableSelect
                options={projectOptions}
                value={projectId}
                onChange={(val) => setProjectId(val)}
                placeholder="Select or search project site..."
                className="w-full"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Department (የጠያቂው ክፍል)
              </label>
              <select
                name="department"
                defaultValue="SITE_OPERATIONS"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
              >
                <option value="SITE_OPERATIONS">Site Operations & Civil Works</option>
                <option value="WORKSHOP_FLEET">Heavy Machinery & Fleet Workshop</option>
                <option value="STORE_MANAGEMENT">Central Stores & Logistics</option>
                <option value="HEAD_OFFICE">Head Office Administration</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Urgency Level (የአስቸኳይነት ደረጃ)
              </label>
              <select
                name="urgency"
                defaultValue="NORMAL"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
              >
                <option value="NORMAL">Normal (መደበኛ - 7-14 Days)</option>
                <option value="HIGH">High (አስፈላጊ - 3-5 Days)</option>
                <option value="EMERGENCY">Emergency / Critical Breakdown (አስቸኳይ - 24-48 Hours)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Required Delivery Date (የሚፈለግበት ቀን)
              </label>
              <input
                name="requiredDate"
                type="date"
                defaultValue={new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0]}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Purpose & Justification (የግዥው ዓላማና ዝርዝር ማብራሪያ)
            </label>
            <textarea
              name="purpose"
              rows={2}
              placeholder="e.g. Critical procurement of structural materials for pier foundations under BoQ Item 2.4..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500 resize-none"
            />
          </div>

          {/* Requisition Line Items */}
          <div className="border border-slate-800 rounded-xl p-3 bg-slate-950/40 space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                Requisition Line Items ({lines.length})
              </span>
              <button
                type="button"
                onClick={addLine}
                className="text-xs text-blue-400 hover:text-blue-300 font-semibold flex items-center gap-1"
              >
                ＋ Add Line Item
              </button>
            </div>

            <div className="space-y-2">
              {lines.map((line, idx) => {
                const sub = (Number(line.quantityRequested) || 0) * (Number(line.estimatedUnitPrice) || 0);
                return (
                  <div key={idx} className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg text-xs space-y-2">
                    <div className="grid grid-cols-12 gap-2 items-center">
                      <div className="col-span-5">
                        <SearchableSelect
                          options={materialSelectOptions}
                          value={line.materialId}
                          onChange={(val) => {
                            const mat = materials.find((m) => m.id === val);
                            updateLine(idx, "materialId", val);
                            if (mat?.unitCost) updateLine(idx, "estimatedUnitPrice", Number(mat.unitCost));
                          }}
                          placeholder="Select or search material..."
                          className="w-full"
                          buttonClassName="py-1.5 text-xs bg-slate-950 border-slate-800"
                        />
                      </div>

                      <div className="col-span-2">
                        <input
                          type="number"
                          min="0.1"
                          step="0.1"
                          placeholder="Qty"
                          value={line.quantityRequested}
                          onChange={(e) => updateLine(idx, "quantityRequested", parseFloat(e.target.value) || 0)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white text-right font-mono"
                        />
                      </div>

                      <div className="col-span-2">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          placeholder="Est. Unit ETB"
                          value={line.estimatedUnitPrice}
                          onChange={(e) => updateLine(idx, "estimatedUnitPrice", parseFloat(e.target.value) || 0)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white text-right font-mono"
                        />
                      </div>

                      <div className="col-span-2 text-right font-mono font-bold text-slate-200">
                        ETB {sub.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>

                      <div className="col-span-1 text-center">
                        {lines.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeLine(idx)}
                            className="text-slate-500 hover:text-rose-400 p-1"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    </div>

                    <input
                      type="text"
                      placeholder="Specifications / Quality Grade (e.g. Grade 60 Rebar, 42.5N OPC)"
                      value={line.specifications}
                      onChange={(e) => updateLine(idx, "specifications", e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-[11px] text-slate-300 placeholder-slate-600"
                    />
                  </div>
                );
              })}
            </div>

            <div className="pt-2 border-t border-slate-800 flex justify-between items-center text-xs">
              <span className="text-slate-400">Total Estimated Cost:</span>
              <span className="font-mono font-bold text-emerald-400 text-sm">
                ETB {grandEstimatedTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-xl transition-colors disabled:opacity-50 shadow-lg shadow-blue-600/20"
            >
              {loading ? "Submitting..." : "Submit Purchase Requisition"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface ApprovePRModalProps {
  prId: string | null;
  prNumber: string | null;
  onClose: () => void;
}

export function ApprovePRModal({ prId, prNumber, onClose }: ApprovePRModalProps) {
  const [remarks, setRemarks] = useState("Approved for RFQ and 3-way vendor comparison");
  const [loading, setLoading] = useState(false);

  if (!prId) return null;

  async function handleApprove() {
    setLoading(true);
    const res = await approvePurchaseRequisition(prId!, remarks);
    setLoading(false);
    if (!res?.success) {
      alert(res?.message || "Failed to approve requisition per workflow rules.");
      return;
    }
    onClose();
  }

  async function handleReject() {
    const reason = prompt("Please provide reason for rejection:");
    if (!reason) return;
    setLoading(true);
    const res = await rejectPurchaseRequisition(prId!, reason);
    setLoading(false);
    if (!res?.success) {
      alert(res?.message || "Failed to reject requisition.");
      return;
    }
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <span>✍️</span> Authorize Requisition ({prNumber})
        </h3>
        <p className="text-xs text-slate-400">
          Verify budget allocation and authorize procurement to issue RFQs to suppliers.
        </p>

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1">Approval Remarks</label>
          <textarea
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            rows={2}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div className="flex justify-between items-center pt-2">
          <button
            type="button"
            onClick={handleReject}
            disabled={loading}
            className="px-3 py-1.5 text-xs font-medium text-rose-400 hover:text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 rounded-xl"
          >
            Reject PR
          </button>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 text-xs text-slate-400 hover:text-white bg-slate-800 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleApprove}
              disabled={loading}
              className="px-4 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl shadow-lg shadow-emerald-600/20"
            >
              {loading ? "Processing..." : "Approve & Authorize RFQ"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export interface PRDetailModalData {
  id: string;
  prNumber: string;
  requisitionDate: string;
  requisitionDateEth?: string | null;
  materialRequestId?: string | null;
  materialRequestNo?: string | null;
  projectId?: string | null;
  projectName?: string | null;
  department: string;
  purpose?: string | null;
  urgency: string;
  status: string;
  requestedByName?: string;
  approvedByName?: string | null;
  approvalRemarks?: string | null;
  itemsCount?: number;
  totalEstimatedCost: number;
  items: Array<{
    id?: string;
    materialId?: string;
    materialCode: string;
    materialName: string;
    uom: string;
    quantityRequested: number;
    estimatedUnitPrice: number | null;
    estimatedTotalPrice: number | null;
    specifications: string | null;
  }>;
}

export function ViewPRModal({
  pr,
  onClose,
}: {
  pr: PRDetailModalData | null;
  onClose: () => void;
}) {
  if (!pr) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        <div className="px-6 py-4 border-b border-slate-800 bg-slate-950/70 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20 text-lg">
              📋
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white font-mono">{pr.prNumber}</h3>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                  pr.status === "APPROVED"
                    ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                    : pr.status === "REJECTED"
                    ? "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                    : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                }`}>
                  {pr.status.replace(/_/g, " ")}
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300">
                  {pr.urgency}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {pr.projectName || "Central Headquarters / General Depot"} • {pr.department}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 overflow-y-auto text-xs">
          {/* Metadata Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 bg-slate-950/60 rounded-xl border border-slate-800/80">
            <div>
              <span className="text-[10px] text-slate-400 uppercase font-semibold block">Date (GC / EC)</span>
              <span className="font-mono text-white font-semibold">
                {new Date(pr.requisitionDate).toLocaleDateString("en-GB")}
              </span>
              {pr.requisitionDateEth && (
                <span className="text-[10px] text-slate-400 block font-mono">{pr.requisitionDateEth}</span>
              )}
            </div>

            <div>
              <span className="text-[10px] text-slate-400 uppercase font-semibold block">Store Request (MR)</span>
              <span className="font-mono text-blue-400 font-semibold">
                {pr.materialRequestNo || "Direct Requisition"}
              </span>
            </div>

            <div>
              <span className="text-[10px] text-slate-400 uppercase font-semibold block">Requested By</span>
              <span className="text-slate-200 font-medium">{pr.requestedByName || "Site Engineer"}</span>
            </div>

            <div>
              <span className="text-[10px] text-slate-400 uppercase font-semibold block">Authorized By</span>
              <span className="text-slate-200 font-medium">{pr.approvedByName || "Pending"}</span>
            </div>
          </div>

          {/* Purpose & Justification */}
          {pr.purpose && (
            <div className="p-3 bg-slate-950/40 rounded-xl border border-slate-800/60">
              <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                Purpose & Justification (የግዥው ዓላማና ማብራሪያ)
              </span>
              <p className="text-slate-300 leading-relaxed">{pr.purpose}</p>
            </div>
          )}

          {/* Remarks */}
          {pr.approvalRemarks && (
            <div className="p-3 bg-emerald-500/5 rounded-xl border border-emerald-500/20 text-emerald-300 text-[11px]">
              <span className="font-bold">Approval Note: </span>
              {pr.approvalRemarks}
            </div>
          )}

          {/* Itemized Lines */}
          <div className="border border-slate-800 rounded-xl overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-950/80 border-b border-slate-800 font-semibold text-slate-300 flex justify-between items-center text-[11px]">
              <span>REQUISITION LINE ITEMS ({pr.items?.length || 0})</span>
              <span className="text-slate-400 font-mono">Model PR-01 Standard</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-950 text-slate-400 text-[10px] uppercase font-mono tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="px-3.5 py-2">Item / Material</th>
                    <th className="px-3.5 py-2 text-right">Quantity</th>
                    <th className="px-3.5 py-2 text-right">Est. Unit (ETB)</th>
                    <th className="px-3.5 py-2 text-right">Subtotal (ETB)</th>
                    <th className="px-3.5 py-2">Specifications</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-300">
                  {pr.items?.map((it, idx) => (
                    <tr key={idx} className="hover:bg-slate-800/30">
                      <td className="px-3.5 py-2.5">
                        <div className="font-semibold text-white">{it.materialName}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{it.materialCode}</div>
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono font-bold text-slate-200">
                        {Number(it.quantityRequested).toLocaleString()} {it.uom}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono text-slate-300">
                        {it.estimatedUnitPrice ? formatETB(Number(it.estimatedUnitPrice)) : "-"}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono font-bold text-emerald-400">
                        {it.estimatedTotalPrice ? formatETB(Number(it.estimatedTotalPrice)) : "-"}
                      </td>
                      <td className="px-3.5 py-2.5 text-slate-400 text-[11px]">
                        {it.specifications || "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-3 bg-slate-950/80 border-t border-slate-800 flex justify-between items-center text-xs">
              <span className="text-slate-400 font-medium">Grand Estimated Total:</span>
              <span className="font-mono font-bold text-emerald-400 text-sm">
                {formatETB(pr.totalEstimatedCost)}
              </span>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/80 flex justify-between items-center">
          <Link
            href={`/procurement/requisitions/reports/requisition-slip?id=${pr.id}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 rounded-xl text-xs font-semibold transition"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Official OF-001 Slip</span>
          </Link>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl text-xs font-medium transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export function EditPRModal({
  pr,
  materials,
  projects,
  onClose,
}: {
  pr: PRDetailModalData | null;
  materials: MaterialItemOpt[];
  projects: ProjectOpt[];
  onClose: () => void;
}) {
  const [projectId, setProjectId] = useState<string>(pr?.projectId || "");
  const [department, setDepartment] = useState<string>(pr?.department || "SITE_OPERATIONS");
  const [urgency, setUrgency] = useState<string>(pr?.urgency || "NORMAL");
  const [requiredDate, setRequiredDate] = useState<string>(new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0]);
  const [purpose, setPurpose] = useState<string>(pr?.purpose || "");
  const [lines, setLines] = useState<Array<{
    materialId: string;
    quantityRequested: number;
    estimatedUnitPrice: number;
    specifications: string;
  }>>(() => {
    if (pr?.items && pr.items.length > 0) {
      return pr.items.map((it) => ({
        materialId: it.materialId || materials.find((m) => m.code === it.materialCode)?.id || materials[0]?.id || "",
        quantityRequested: Number(it.quantityRequested) || 1,
        estimatedUnitPrice: Number(it.estimatedUnitPrice) || 0,
        specifications: it.specifications || "",
      }));
    }
    return [
      {
        materialId: materials[0]?.id || "",
        quantityRequested: 10,
        estimatedUnitPrice: materials[0]?.unitCost ? Number(materials[0].unitCost) : 100,
        specifications: "",
      },
    ];
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const projectOptions: SelectOption[] = useMemo(
    () => [
      {
        value: "",
        label: "Head Office / General Reserve",
        subLabel: "Central Depot Buffer",
        badge: "Corporate",
        badgeColor: "purple" as const,
      },
      ...projects.map((p) => ({
        value: p.id,
        label: p.name,
        subLabel: p.code,
        badge: "Site",
        badgeColor: "blue" as const,
      })),
    ],
    [projects]
  );

  const materialSelectOptions: SelectOption[] = useMemo(
    () =>
      materials.map((m) => ({
        value: m.id,
        label: m.name,
        subLabel: m.code + (m.unitCost ? ` • Est: ${Number(m.unitCost).toFixed(2)} ETB` : ""),
        badge: m.uom,
        badgeColor: "emerald" as const,
      })),
    [materials]
  );

  if (!pr) return null;

  function addLine() {
    setLines([
      ...lines,
      {
        materialId: materials[0]?.id || "",
        quantityRequested: 1,
        estimatedUnitPrice: materials[0]?.unitCost ? Number(materials[0].unitCost) : 0,
        specifications: "",
      },
    ]);
  }

  function removeLine(idx: number) {
    if (lines.length > 1) {
      setLines(lines.filter((_, i) => i !== idx));
    }
  }

  function updateLine(idx: number, field: string, val: any) {
    const updated = [...lines];
    (updated[idx] as any)[field] = val;
    setLines(updated);
  }

  const grandEstimatedTotal = lines.reduce(
    (sum, l) => sum + (Number(l.quantityRequested) || 0) * (Number(l.estimatedUnitPrice) || 0),
    0
  );

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData();
    formData.append("id", pr!.id);
    formData.append("projectId", projectId);
    formData.append("department", department);
    formData.append("urgency", urgency);
    formData.append("requiredDate", requiredDate);
    formData.append("purpose", purpose);
    formData.append("itemsJson", JSON.stringify(lines));

    const res = await updatePurchaseRequisition(formData);
    setLoading(false);

    if (res.success) {
      onClose();
    } else {
      setError(res.message || "Failed to update purchase requisition.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        <div className="px-6 py-4 border-b border-slate-800 bg-slate-950/70 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
                <Edit3 className="w-4 h-4" />
              </span>
              Edit Purchase Requisition ({pr.prNumber})
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Update project site, justification, delivery urgency, or requisitioned line items
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto text-xs">
          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-xs text-rose-400 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Project Site (የሥራ ቦታ / ሳይት)
              </label>
              <SearchableSelect
                options={projectOptions}
                value={projectId}
                onChange={(val) => setProjectId(val)}
                placeholder="Select or search project site..."
                className="w-full"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Department (የጠያቂው ክፍል)
              </label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
              >
                <option value="SITE_OPERATIONS">Site Operations & Civil Works</option>
                <option value="WORKSHOP_FLEET">Heavy Machinery & Fleet Workshop</option>
                <option value="STORE_MANAGEMENT">Central Stores & Logistics</option>
                <option value="HEAD_OFFICE">Head Office Administration</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Urgency Level (የአስቸኳይነት ደረጃ)
              </label>
              <select
                value={urgency}
                onChange={(e) => setUrgency(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
              >
                <option value="NORMAL">Normal (መደበኛ - 7-14 Days)</option>
                <option value="HIGH">High (አስፈላጊ - 3-5 Days)</option>
                <option value="EMERGENCY">Emergency / Critical Breakdown (አስቸኳይ - 24-48 Hours)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Required Delivery Date (የሚፈለግበት ቀን)
              </label>
              <input
                type="date"
                value={requiredDate}
                onChange={(e) => setRequiredDate(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Purpose & Justification (የግዥው ዓላማና ዝርዝር ማብራሪያ)
            </label>
            <textarea
              rows={2}
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="e.g. Procurement of structural materials for pier foundations..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500 resize-none"
            />
          </div>

          {/* Requisition Line Items */}
          <div className="border border-slate-800 rounded-xl p-3 bg-slate-950/40 space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                Requisition Line Items ({lines.length})
              </span>
              <button
                type="button"
                onClick={addLine}
                className="text-xs text-blue-400 hover:text-blue-300 font-semibold flex items-center gap-1 cursor-pointer"
              >
                ＋ Add Line Item
              </button>
            </div>

            <div className="space-y-2">
              {lines.map((line, idx) => {
                const sub = (Number(line.quantityRequested) || 0) * (Number(line.estimatedUnitPrice) || 0);
                return (
                  <div key={idx} className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg text-xs space-y-2">
                    <div className="grid grid-cols-12 gap-2 items-center">
                      <div className="col-span-5">
                        <SearchableSelect
                          options={materialSelectOptions}
                          value={line.materialId}
                          onChange={(val) => {
                            const mat = materials.find((m) => m.id === val);
                            updateLine(idx, "materialId", val);
                            if (mat?.unitCost) updateLine(idx, "estimatedUnitPrice", Number(mat.unitCost));
                          }}
                          placeholder="Select or search material..."
                          className="w-full"
                          buttonClassName="py-1.5 text-xs bg-slate-950 border-slate-800"
                        />
                      </div>

                      <div className="col-span-2">
                        <input
                          type="number"
                          min="0.1"
                          step="0.1"
                          placeholder="Qty"
                          value={line.quantityRequested}
                          onChange={(e) => updateLine(idx, "quantityRequested", parseFloat(e.target.value) || 0)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white text-right font-mono"
                        />
                      </div>

                      <div className="col-span-2">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          placeholder="Est. Unit ETB"
                          value={line.estimatedUnitPrice}
                          onChange={(e) => updateLine(idx, "estimatedUnitPrice", parseFloat(e.target.value) || 0)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white text-right font-mono"
                        />
                      </div>

                      <div className="col-span-2 text-right font-mono font-bold text-slate-200">
                        {formatETB(sub)}
                      </div>

                      <div className="col-span-1 text-center">
                        {lines.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeLine(idx)}
                            className="text-slate-500 hover:text-rose-400 p-1"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    </div>

                    <input
                      type="text"
                      placeholder="Specifications / Quality Grade (e.g. Grade 60 Rebar, 42.5N OPC)"
                      value={line.specifications}
                      onChange={(e) => updateLine(idx, "specifications", e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-[11px] text-slate-300 placeholder-slate-600"
                    />
                  </div>
                );
              })}
            </div>

            <div className="pt-2 border-t border-slate-800 flex justify-between items-center text-xs">
              <span className="text-slate-400">Total Estimated Cost:</span>
              <span className="font-mono font-bold text-emerald-400 text-sm">
                {formatETB(grandEstimatedTotal)}
              </span>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-500 rounded-xl transition-colors disabled:opacity-50 shadow-lg shadow-amber-600/20"
            >
              {loading ? "Saving..." : "Save Requisition Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function DeletePRModal({
  pr,
  onClose,
}: {
  pr: { id: string; prNumber: string; status: string; totalEstimatedCost: number } | null;
  onClose: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!pr) return null;

  async function handleDelete() {
    setLoading(true);
    setError(null);
    const res = await deletePurchaseRequisition(pr!.id);
    setLoading(false);

    if (res.success) {
      onClose();
    } else {
      setError(res.message || "Failed to delete purchase requisition.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/20">
            <Trash2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Delete Purchase Requisition</h3>
            <p className="text-xs text-slate-400 font-mono mt-0.5">{pr.prNumber}</p>
          </div>
        </div>

        {error && (
          <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-xs text-rose-400 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 text-xs space-y-2">
          <div className="flex justify-between text-slate-400">
            <span>Status:</span>
            <span className="font-semibold text-white">{pr.status}</span>
          </div>
          <div className="flex justify-between text-slate-400">
            <span>Estimated Budget:</span>
            <span className="font-mono font-bold text-emerald-400">{formatETB(pr.totalEstimatedCost)}</span>
          </div>
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          Are you sure you want to delete this purchase requisition? This action will permanently remove the requisition and its line items. Requisitions with active quotations or purchase orders cannot be deleted.
        </p>

        <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={loading}
            className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 rounded-xl transition shadow-lg shadow-rose-600/20 disabled:opacity-50"
          >
            {loading ? "Deleting..." : "Confirm Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}


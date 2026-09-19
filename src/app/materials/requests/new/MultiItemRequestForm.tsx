"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Plus, Trash2, Loader2, ArrowLeft, PackageCheck } from "lucide-react";
import { submitMultiItemRequest } from "../actions";

interface MaterialOption {
  id: string;
  name: string;
  code: string;
  uom: string;
}

interface ProjectOption {
  id: string;
  name: string;
  code: string;
}

interface RowItem {
  id: string; // client temporary id
  materialId: string;
  quantity: number;
}

export function MultiItemRequestForm({
  projects,
  materials,
}: {
  projects: ProjectOption[];
  materials: MaterialOption[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [projectId, setProjectId] = useState(projects[0]?.id || "");
  const [rows, setRows] = useState<RowItem[]>([
    { id: "1", materialId: materials[0]?.id || "", quantity: 50 },
  ]);

  const addRow = () => {
    setRows([
      ...rows,
      { id: Date.now().toString(), materialId: materials[0]?.id || "", quantity: 10 },
    ]);
  };

  const removeRow = (id: string) => {
    if (rows.length === 1) return;
    setRows(rows.filter((r) => r.id !== id));
  };

  const updateRow = (id: string, field: "materialId" | "quantity", value: any) => {
    setRows(
      rows.map((r) => (r.id === id ? { ...r, [field]: value } : r))
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!projectId) {
      alert("Please select an active project site.");
      return;
    }

    if (rows.length === 0) {
      alert("Please specify at least one material item.");
      return;
    }

    const payload = rows.map((r) => ({
      materialId: r.materialId,
      quantity: Number(r.quantity),
    }));

    const formData = new FormData();
    formData.append("projectId", projectId);
    formData.append("items", JSON.stringify(payload));

    startTransition(async () => {
      const res = await submitMultiItemRequest(formData);
      if (res.success) {
        router.push("/materials/requests");
      } else {
        alert(res.message || "Failed to create requisition.");
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Project Selector */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs">
        <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-2">
          Allocated Construction Project Site *
        </label>
        <select
          value={projectId}
          onChange={(e) => setProjectId(e.target.value)}
          required
          className="w-full text-sm rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-3 text-gray-900 dark:text-white font-medium"
        >
          <option value="">-- Select Project Site --</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.code})
            </option>
          ))}
        </select>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1.5">
          Materials will be allocated and debited to this project site code upon Store Issue Voucher (SIV) execution.
        </p>
      </div>

      {/* Item Rows Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              Requested Materials Schedule
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Select material items, specify required quantities, and submit for PM approval
            </p>
          </div>
          <button
            type="button"
            onClick={addRow}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-900 hover:bg-blue-100 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Item Row
          </button>
        </div>

        <div className="space-y-3">
          {rows.map((row, idx) => {
            const selectedMat = materials.find((m) => m.id === row.materialId);
            return (
              <div
                key={row.id}
                className="flex flex-col sm:flex-row items-start sm:items-center gap-3 p-3 bg-gray-50 dark:bg-slate-950/60 rounded-xl border border-gray-100 dark:border-slate-800 text-xs"
              >
                <span className="w-6 font-mono font-bold text-gray-400 text-center">
                  #{idx + 1}
                </span>

                <div className="flex-1 w-full">
                  <select
                    value={row.materialId}
                    onChange={(e) => updateRow(row.id, "materialId", e.target.value)}
                    required
                    className="w-full rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white font-medium"
                  >
                    {materials.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} [{m.code}] ({m.uom})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="w-full sm:w-44 flex items-center gap-2">
                  <input
                    type="number"
                    min="0.1"
                    step="0.1"
                    required
                    value={row.quantity}
                    onChange={(e) => updateRow(row.id, "quantity", parseFloat(e.target.value) || 0)}
                    placeholder="Qty"
                    className="w-full rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white font-mono text-right"
                  />
                  <span className="w-16 font-semibold text-gray-500 dark:text-gray-400 truncate">
                    {selectedMat?.uom || "units"}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => removeRow(row.id)}
                  disabled={rows.length === 1}
                  className="p-2 text-gray-400 hover:text-red-600 disabled:opacity-30 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Action Footer */}
      <div className="flex justify-end items-center gap-3">
        <Link
          href="/materials/requests"
          className="px-5 py-2.5 text-xs font-semibold rounded-xl border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={isPending}
          className="px-6 py-2.5 text-xs font-semibold rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-sm flex items-center gap-2 transition-all disabled:opacity-50"
        >
          {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <PackageCheck className="w-4 h-4" />}
          Submit Multi-Item Requisition
        </button>
      </div>
    </form>
  );
}

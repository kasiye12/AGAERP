"use client";

import React, { useState } from "react";
import {
  X,
  Plus,
  Trash2,
  FolderPlus,
  Layers,
  AlertCircle,
  CheckCircle2,
  Building2,
  Hash,
} from "lucide-react";
import { createCostCategory, deleteCostCategory } from "./actions";

export interface CostCategoryItem {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  displayOrder?: number;
  projectId?: string | null;
  _count?: { boqItems: number };
}

interface ProjectOption {
  id: string;
  name: string;
  code: string;
}

interface CostCategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: CostCategoryItem[];
  projects: ProjectOption[];
  defaultProjectId?: string;
  onCategoryCreated?: (category: CostCategoryItem) => void;
  onCategoryDeleted?: (categoryId: string) => void;
}

export function CostCategoryModal({
  isOpen,
  onClose,
  categories: initialCategories,
  projects,
  defaultProjectId,
  onCategoryCreated,
  onCategoryDeleted,
}: CostCategoryModalProps) {
  const [categories, setCategories] = useState<CostCategoryItem[]>(initialCategories);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [displayOrder, setDisplayOrder] = useState<number>(initialCategories.length + 1);
  const [projectId, setProjectId] = useState<string>(defaultProjectId || "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  if (!isOpen) return null;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (!code.trim() || !name.trim()) {
      setErrorMsg("Please provide both category code and name.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await createCostCategory({
        code: code.trim(),
        name: name.trim(),
        description: description.trim() || undefined,
        displayOrder: Number(displayOrder) || 0,
        projectId: projectId || null,
      });

      if (res.success && res.category) {
        const newCat: CostCategoryItem = {
          ...res.category,
          _count: { boqItems: 0 },
        };
        setCategories((prev) => [...prev, newCat]);
        setSuccessMsg(`Cost category "${newCat.code} - ${newCat.name}" created successfully!`);
        setCode("");
        setName("");
        setDescription("");
        setDisplayOrder(categories.length + 2);
        if (onCategoryCreated) {
          onCategoryCreated(newCat);
        }
      } else {
        setErrorMsg(res.error || "Failed to create category");
      }
    } catch (err: any) {
      setErrorMsg(err.message || "An unexpected error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string, catName: string) => {
    if (!confirm(`Are you sure you want to delete category "${catName}"?`)) {
      return;
    }

    setErrorMsg("");
    setSuccessMsg("");
    setDeletingId(id);

    try {
      const res = await deleteCostCategory(id);
      if (res.success) {
        setCategories((prev) => prev.filter((c) => c.id !== id));
        setSuccessMsg(`Category deleted successfully.`);
        if (onCategoryDeleted) {
          onCategoryDeleted(id);
        }
      } else {
        setErrorMsg(res.error || "Failed to delete category");
      }
    } catch (err: any) {
      setErrorMsg(err.message || "An error occurred");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-600 text-white shadow-xs">
              <FolderPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Cost Categories Management
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                የወጪ ምድቦች ማስተዳደሪያ &bull; Organize BOQ items into standard trade divisions
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Create Form Card */}
          <div className="p-4 rounded-xl border border-blue-100 dark:border-blue-900/40 bg-blue-50/40 dark:bg-blue-950/20">
            <h3 className="text-xs font-bold text-blue-900 dark:text-blue-300 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-blue-600" />
              <span>Add New Cost Category (አዲስ የወጪ ምድብ ጨምር)</span>
            </h3>

            <form onSubmit={handleCreate} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-3">
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Code (ምልክት) *
                  </label>
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="e.g. F"
                    required
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-slate-900 dark:text-white uppercase focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>

                <div className="sm:col-span-6">
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Category Name (የምድብ ስም) *
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. F - LANDSCAPING & EXTERNAL WORKS"
                    required
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Display Order
                  </label>
                  <input
                    type="number"
                    value={displayOrder}
                    onChange={(e) => setDisplayOrder(Number(e.target.value))}
                    min={1}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                <div className="sm:col-span-8">
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Associated Project
                  </label>
                  <select
                    value={projectId}
                    onChange={(e) => setProjectId(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                  >
                    <option value="">🌐 Global (Available across all projects)</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        [{p.code}] {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-4 flex justify-end">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-xs transition-colors disabled:opacity-50"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isSubmitting ? "Creating..." : "Create Category"}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>

          {/* Existing Categories List */}
          <div>
            <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-2.5 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-slate-500" />
                <span>Existing Categories ({categories.length})</span>
              </span>
              <span className="text-[11px] font-normal text-slate-500 lowercase">
                sorted by display order
              </span>
            </h3>

            {categories.length === 0 ? (
              <div className="text-center py-8 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                <Layers className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                <p className="text-xs text-slate-500">No cost categories created yet.</p>
              </div>
            ) : (
              <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
                {categories.map((cat) => {
                  const itemsCount = cat._count?.boqItems ?? 0;
                  const prj = projects.find((p) => p.id === cat.projectId);

                  return (
                    <div
                      key={cat.id}
                      className="p-3 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 flex items-center justify-between gap-3 transition-colors text-xs"
                    >
                      <div className="flex items-center gap-3">
                        <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 font-mono font-bold text-slate-700 dark:text-slate-300">
                          {cat.code}
                        </span>
                        <div>
                          <div className="font-semibold text-slate-900 dark:text-white">
                            {cat.name}
                          </div>
                          <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-500">
                            {prj ? (
                              <span className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400">
                                <Building2 className="w-3 h-3" />
                                {prj.code}
                              </span>
                            ) : (
                              <span className="text-slate-400">Global</span>
                            )}
                            <span>&bull;</span>
                            <span>Order: #{cat.displayOrder ?? 0}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                          {itemsCount} {itemsCount === 1 ? "item" : "items"}
                        </span>
                        <button
                          type="button"
                          disabled={itemsCount > 0 || deletingId === cat.id}
                          onClick={() => handleDelete(cat.id, cat.name)}
                          title={
                            itemsCount > 0
                              ? "Cannot delete category with assigned BOQ items"
                              : "Delete cost category"
                          }
                          className="p-1.5 text-slate-400 hover:text-red-600 disabled:opacity-30 disabled:hover:text-slate-400 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

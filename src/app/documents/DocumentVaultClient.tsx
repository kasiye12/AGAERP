"use client";

import { useState, useMemo } from "react";
import {
  FileText,
  Search,
  Tag,
  Calendar,
  Folder,
  Plus,
  Filter,
  ShieldCheck,
  FileCode,
  FileCheck,
  Briefcase,
  Layers,
  Lock,
  Download,
  Printer,
  Eye,
  SlidersHorizontal,
  CheckCircle2,
  AlertTriangle,
  Building2,
  ExternalLink,
  Clock,
  Archive,
} from "lucide-react";
import {
  AddDocumentModal,
  EditDocumentModal,
  DocumentPreviewModal,
  ToggleDocumentStatusButton,
  DeleteDocumentButton,
  DocumentRecordData,
} from "./DocumentModals";
import { formatDeterministicDate } from "@/lib/dateUtils";
import type { UserDocumentPermissions } from "@/types/permissions";

interface Props {
  documents: DocumentRecordData[];
  userPermissions?: UserDocumentPermissions;
}

export function DocumentVaultClient({ documents, userPermissions }: Props) {
  const [activeTab, setActiveTab] = useState<
    "vault" | "compliance" | "security"
  >("vault");
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [deptFilter, setDeptFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

  const canCreate = userPermissions ? userPermissions.canCreate : true;
  const canEdit = userPermissions ? userPermissions.canEdit : true;
  const canToggleStatus = userPermissions ? userPermissions.canToggleStatus : true;
  const canDelete = userPermissions ? userPermissions.canDelete : true;
  const canExport = userPermissions ? userPermissions.canExport : true;
  const canIssuePads = userPermissions ? userPermissions.canIssuePads : true;

  // Executive KPI Counts
  const totalCount = documents.length;
  const drawingCount = documents.filter((d) => d.documentType === "DRAWING").length;
  const contractCount = documents.filter((d) => d.documentType === "CONTRACT").length;
  const complianceCount = documents.filter(
    (d) => d.documentType === "COMPLIANCE"
  ).length;

  const departments = Array.from(new Set(documents.map((d) => d.department)));

  const typeColorMap: Record<string, string> = {
    DRAWING: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300",
    CONTRACT: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
    COMPLIANCE: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300",
    MANUAL: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300",
    MEMO: "bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300",
    SPECIFICATION: "bg-cyan-100 text-cyan-800 dark:bg-cyan-900/40 dark:text-cyan-300",
  };

  // Filtered documents
  const filteredDocuments = useMemo(() => {
    return documents.filter((doc) => {
      const q = searchTerm.toLowerCase();
      const matchesSearch =
        doc.title.toLowerCase().includes(q) ||
        doc.referenceNumber.toLowerCase().includes(q) ||
        doc.classId.toLowerCase().includes(q) ||
        (doc.subClassId && doc.subClassId.toLowerCase().includes(q)) ||
        (doc.tags && doc.tags.toLowerCase().includes(q)) ||
        doc.department.toLowerCase().includes(q);

      const matchesType = typeFilter === "ALL" || doc.documentType === typeFilter;
      const matchesDept = deptFilter === "ALL" || doc.department === deptFilter;
      const matchesStatus =
        statusFilter === "ALL" || doc.status === statusFilter;

      return matchesSearch && matchesType && matchesDept && matchesStatus;
    });
  }, [documents, searchTerm, typeFilter, deptFilter, statusFilter]);

  // Compliance specific records
  const complianceRecords = useMemo(() => {
    return documents.filter(
      (d) =>
        d.documentType === "COMPLIANCE" ||
        d.classId.startsWith("LIC") ||
        d.classId.startsWith("TAX") ||
        d.classId.startsWith("HSE")
    );
  }, [documents]);

  return (
    <div className="space-y-6">
      {/* Metric Quick Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-50 dark:bg-blue-950/50 rounded-lg text-blue-600 dark:text-blue-400">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Total Cataloged
              </p>
              <p className="text-xl font-bold text-slate-900 dark:text-white">
                {totalCount}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950/50 rounded-lg text-indigo-600 dark:text-indigo-400">
              <FileCode className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Drawings & Plans
              </p>
              <p className="text-xl font-bold text-slate-900 dark:text-white">
                {drawingCount}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-50 dark:bg-amber-950/50 rounded-lg text-amber-600 dark:text-amber-400">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Contracts & Legal
              </p>
              <p className="text-xl font-bold text-slate-900 dark:text-white">
                {contractCount}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/50 rounded-lg text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Safety & Compliance
              </p>
              <p className="text-xl font-bold text-slate-900 dark:text-white">
                {complianceCount}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* User Role Permissions Status Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white rounded-xl p-4 sm:p-5 border border-blue-900/40 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 bg-blue-600/30 border border-blue-500/40 rounded-xl text-blue-400 shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-white tracking-wide">
                  Operational Document Governance
                </span>
                <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  User Permissions Active (No Admin/SA Required)
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1 max-w-2xl">
                Document operations are governed dynamically by your assigned role permissions. Standard operational roles (Project Managers, Resident Engineers, Storekeepers, Senior Accountants, Commercial Directors) can catalog, edit, and manage records directly without requiring System Administrator privileges.
              </p>
              <div className="mt-2 text-xs text-slate-300 flex flex-wrap items-center gap-x-4 gap-y-1">
                <span>
                  Active Role: <strong className="text-white font-semibold">{userPermissions?.roleName || "Operational Role"}</strong>
                </span>
                <span className="text-slate-500">•</span>
                <span>
                  User: <strong className="text-blue-300 font-mono">{userPermissions?.username || "Authenticated User"}</strong>
                </span>
              </div>
            </div>
          </div>

          {/* Granular Capabilities Pill Matrix */}
          <div className="flex flex-wrap items-center gap-1.5 md:max-w-xs justify-start md:justify-end">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold ${
                canCreate
                  ? "bg-emerald-950/70 border border-emerald-500/40 text-emerald-300"
                  : "bg-slate-800/80 border border-slate-700 text-slate-500 line-through"
              }`}
              title={canCreate ? "Permission granted to catalog new documents" : "Create permission not assigned"}
            >
              {canCreate ? <CheckCircle2 className="w-3 h-3 text-emerald-400" /> : <Lock className="w-3 h-3 text-slate-500" />}
              Create
            </span>

            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold ${
                canEdit
                  ? "bg-emerald-950/70 border border-emerald-500/40 text-emerald-300"
                  : "bg-slate-800/80 border border-slate-700 text-slate-500 line-through"
              }`}
              title={canEdit ? "Permission granted to edit documents" : "Edit permission not assigned"}
            >
              {canEdit ? <CheckCircle2 className="w-3 h-3 text-emerald-400" /> : <Lock className="w-3 h-3 text-slate-500" />}
              Edit
            </span>

            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold ${
                canToggleStatus
                  ? "bg-emerald-950/70 border border-emerald-500/40 text-emerald-300"
                  : "bg-slate-800/80 border border-slate-700 text-slate-500 line-through"
              }`}
              title={canToggleStatus ? "Permission granted to archive/activate status" : "Status toggling not assigned"}
            >
              {canToggleStatus ? <CheckCircle2 className="w-3 h-3 text-emerald-400" /> : <Lock className="w-3 h-3 text-slate-500" />}
              Status
            </span>

            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold ${
                canDelete
                  ? "bg-rose-950/70 border border-rose-500/40 text-rose-300"
                  : "bg-slate-800/80 border border-slate-700 text-slate-500 line-through"
              }`}
              title={canDelete ? "Permission granted to delete records" : "Delete permission not assigned"}
            >
              {canDelete ? <CheckCircle2 className="w-3 h-3 text-rose-400" /> : <Lock className="w-3 h-3 text-slate-500" />}
              Delete
            </span>

            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold ${
                canExport
                  ? "bg-blue-950/70 border border-blue-500/40 text-blue-300"
                  : "bg-slate-800/80 border border-slate-700 text-slate-500 line-through"
              }`}
              title={canExport ? "Permission granted to export document repository data" : "Export permission not assigned"}
            >
              {canExport ? <CheckCircle2 className="w-3 h-3 text-blue-400" /> : <Lock className="w-3 h-3 text-slate-500" />}
              Export
            </span>

            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold ${
                canIssuePads
                  ? "bg-indigo-950/70 border border-indigo-500/40 text-indigo-300"
                  : "bg-slate-800/80 border border-slate-700 text-slate-500 line-through"
              }`}
              title={canIssuePads ? "Permission granted to issue digital pads vouchers" : "Digital pads permission not assigned"}
            >
              {canIssuePads ? <CheckCircle2 className="w-3 h-3 text-indigo-400" /> : <Lock className="w-3 h-3 text-slate-500" />}
              Pads
            </span>
          </div>
        </div>
      </div>

      {/* Action and Filter Control Bar */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* Search */}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search title, ref#, class, tags..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Type Filter */}
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300"
          >
            <option value="ALL">All Categories</option>
            <option value="DRAWING">Drawings & Blueprints</option>
            <option value="CONTRACT">Contracts & FIDIC</option>
            <option value="COMPLIANCE">Compliance & Certs</option>
            <option value="MANUAL">Manuals & SOPs</option>
            <option value="MEMO">Executive Memos</option>
            <option value="SPECIFICATION">Specifications</option>
          </select>

          {/* Department Filter */}
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300"
          >
            <option value="ALL">All Departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="ARCHIVED">ARCHIVED</option>
          </select>

          {(searchTerm || typeFilter !== "ALL" || deptFilter !== "ALL" || statusFilter !== "ALL") && (
            <button
              onClick={() => {
                setSearchTerm("");
                setTypeFilter("ALL");
                setDeptFilter("ALL");
                setStatusFilter("ALL");
              }}
              className="text-xs text-rose-600 hover:text-rose-700 dark:text-rose-400 font-medium"
            >
              Reset Filters
            </button>
          )}
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto justify-end">
          {canCreate ? (
            <AddDocumentModal />
          ) : (
            <div className="text-xs text-slate-400 dark:text-slate-500 italic bg-slate-100 dark:bg-slate-800/60 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700/60 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-slate-400" />
              <span>Cataloging restricted to authorized document roles</span>
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-6 text-sm">
        <button
          onClick={() => setActiveTab("vault")}
          className={`pb-3 font-semibold transition-colors flex items-center gap-2 ${
            activeTab === "vault"
              ? "border-b-2 border-blue-600 text-blue-600 dark:text-blue-400"
              : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          }`}
        >
          <Folder className="w-4 h-4" />
          Digital Asset Vault (DAM-DRS)
          <span className="px-2 py-0.5 rounded-full text-xs bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            {filteredDocuments.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("compliance")}
          className={`pb-3 font-semibold transition-colors flex items-center gap-2 ${
            activeTab === "compliance"
              ? "border-b-2 border-blue-600 text-blue-600 dark:text-blue-400"
              : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          Statutory Compliance & Licensure Hub
          <span className="px-2 py-0.5 rounded-full text-xs bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            {complianceRecords.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("security")}
          className={`pb-3 font-semibold transition-colors flex items-center gap-2 ${
            activeTab === "security"
              ? "border-b-2 border-blue-600 text-blue-600 dark:text-blue-400"
              : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          }`}
        >
          <Lock className="w-4 h-4" />
          INSA Archival Security & Legal Policy
        </button>
      </div>

      {/* TAB 1: DIGITAL ASSET VAULT */}
      {activeTab === "vault" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Showing {filteredDocuments.length} of {documents.length} cataloged digital assets
            </span>
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
              <button
                onClick={() => setViewMode("grid")}
                className={`px-2.5 py-1 text-xs font-medium rounded ${
                  viewMode === "grid"
                    ? "bg-white dark:bg-slate-700 shadow-sm text-slate-900 dark:text-white"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                Cards Grid
              </button>
              <button
                onClick={() => setViewMode("table")}
                className={`px-2.5 py-1 text-xs font-medium rounded ${
                  viewMode === "table"
                    ? "bg-white dark:bg-slate-700 shadow-sm text-slate-900 dark:text-white"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                Table View
              </button>
            </div>
          </div>

          {viewMode === "grid" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredDocuments.length === 0 ? (
                <div className="col-span-full p-12 text-center text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                  <FileText className="w-8 h-8 mx-auto text-slate-400 mb-2" />
                  <p className="font-medium text-sm">No document records match criteria.</p>
                </div>
              ) : (
                filteredDocuments.map((doc) => {
                  const badgeClass =
                    typeColorMap[doc.documentType] ||
                    "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300";

                  return (
                    <div
                      key={doc.id}
                      className="bg-white dark:bg-slate-900 shadow-sm hover:shadow-md rounded-xl p-5 border border-slate-200 dark:border-slate-800 transition-all flex flex-col justify-between text-left"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-3">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 bg-blue-50 dark:bg-blue-950/60 rounded-lg flex items-center justify-center text-blue-600 shrink-0">
                              <FileText className="h-5 w-5" />
                            </div>
                            <div>
                              <span
                                className={`inline-block px-2 py-0.5 text-[10px] font-bold uppercase rounded-md tracking-wider ${badgeClass}`}
                              >
                                {doc.documentType}
                              </span>
                              <div className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                                {doc.referenceNumber}
                              </div>
                            </div>
                          </div>
                          <span
                            className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-full tracking-wider shrink-0 ${
                              doc.status === "ACTIVE"
                                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400"
                                : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                            }`}
                          >
                            {doc.status}
                          </span>
                        </div>

                        <h3
                          className="text-sm font-bold text-slate-900 dark:text-white line-clamp-2 mb-3 leading-snug"
                          title={doc.title}
                        >
                          {doc.title}
                        </h3>

                        <div className="space-y-1.5 mb-4 text-xs text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-lg">
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                              <Folder className="w-3.5 h-3.5" /> Class ID:
                            </span>
                            <span className="font-semibold text-slate-800 dark:text-slate-200">
                              {doc.classId}
                              {doc.subClassId && (
                                <span className="text-slate-400 font-normal">
                                  {" "}
                                  / {doc.subClassId}
                                </span>
                              )}
                            </span>
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                              <Building2 className="w-3.5 h-3.5" /> Department:
                            </span>
                            <span className="font-semibold text-slate-800 dark:text-slate-200">
                              {doc.department}
                            </span>
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                              <Calendar className="w-3.5 h-3.5" /> Issued:
                            </span>
                            <span className="font-semibold text-slate-800 dark:text-slate-200">
                              {formatDeterministicDate(doc.issueDate)}
                            </span>
                          </div>
                        </div>

                        {doc.tags && (
                          <div className="flex flex-wrap gap-1.5 mb-3">
                            {doc.tags.split(",").map((tag, idx) => (
                              <span
                                key={idx}
                                className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] rounded-md font-mono"
                              >
                                #{tag.trim()}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-3 mt-2 text-xs">
                        <span className="text-slate-400 font-mono text-[11px]">
                          ID: {doc.id.slice(0, 8)}...
                        </span>
                        <div className="flex items-center gap-1">
                          <DocumentPreviewModal document={doc} />
                          {canEdit && <EditDocumentModal document={doc} />}
                          {canToggleStatus && (
                            <ToggleDocumentStatusButton
                              id={doc.id}
                              currentStatus={doc.status}
                            />
                          )}
                          {canDelete && (
                            <DeleteDocumentButton
                              id={doc.id}
                              title={doc.title}
                            />
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-semibold uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Ref Number</th>
                    <th className="py-3 px-4">Document Title</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Class ID</th>
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4">Issue Date</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredDocuments.map((doc) => (
                    <tr key={doc.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-mono font-bold text-slate-900 dark:text-white">
                        {doc.referenceNumber}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-800 dark:text-slate-200">
                        {doc.title}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            typeColorMap[doc.documentType] || ""
                          }`}
                        >
                          {doc.documentType}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-400">
                        {doc.classId}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                        {doc.department}
                      </td>
                      <td className="py-3 px-4 text-slate-500 dark:text-slate-400">
                        {formatDeterministicDate(doc.issueDate)}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            doc.status === "ACTIVE"
                              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400"
                              : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                          }`}
                        >
                          {doc.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right space-x-1">
                        <DocumentPreviewModal document={doc} />
                        {canEdit && <EditDocumentModal document={doc} />}
                        {canToggleStatus && (
                          <ToggleDocumentStatusButton
                            id={doc.id}
                            currentStatus={doc.status}
                          />
                        )}
                        {canDelete && (
                          <DeleteDocumentButton
                            id={doc.id}
                            title={doc.title}
                          />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: STATUTORY COMPLIANCE & LICENSURE HUB */}
      {activeTab === "compliance" && (
        <div className="space-y-6 text-left">
          <div className="bg-emerald-50/40 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900 rounded-xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <ShieldCheck className="w-6 h-6 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
              <div>
                <h3 className="text-sm font-bold text-emerald-900 dark:text-emerald-200">
                  Statutory Contractor Licensure & Prequalification Vault
                </h3>
                <p className="text-xs text-emerald-700 dark:text-emerald-300 mt-0.5">
                  Mandatory regulatory certificates required for Ethiopian public infrastructure tenders and ERA works.
                </p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-300">
              {complianceRecords.length} Active Permits
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {complianceRecords.map((c) => (
              <div
                key={c.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-3"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 font-bold">
                      {c.referenceNumber}
                    </span>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-1.5">
                      {c.title}
                    </h4>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    VALID
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-lg">
                  <div>
                    <span className="text-slate-400 block">Class / Authority:</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200 font-mono">
                      {c.classId} {c.subClassId ? `(${c.subClassId})` : ""}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Registration Date:</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {formatDeterministicDate(c.issueDate)}
                    </span>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                  <span className="text-slate-500 dark:text-slate-400">
                    Custodian: <strong>{c.department}</strong>
                  </span>
                  <DocumentPreviewModal document={c} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: INSA ARCHIVAL SECURITY & LEGAL POLICY */}
      {activeTab === "security" && (
        <div className="space-y-6 text-left">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="flex items-center gap-3 text-blue-600 dark:text-blue-400">
                <Lock className="w-6 h-6" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  INSA Information Classification Standard
                </h3>
              </div>

              <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-100 dark:border-slate-800">
                  <span className="font-bold text-rose-700 dark:text-rose-400 block mb-0.5">
                    Level 4: RESTRICTED
                  </span>
                  <p>
                    Confined to Executive Board members. Includes corporate capital restructuring, board resolutions, M&A filings, and sensitive litigation documents.
                  </p>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-100 dark:border-slate-800">
                  <span className="font-bold text-amber-700 dark:text-amber-400 block mb-0.5">
                    Level 3: CONFIDENTIAL
                  </span>
                  <p>
                    Commercial and financial records, including FIDIC contractual agreements, payment certificates, subcontractor rates, and staff payroll data.
                  </p>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-100 dark:border-slate-800">
                  <span className="font-bold text-blue-700 dark:text-blue-400 block mb-0.5">
                    Level 2: INTERNAL
                  </span>
                  <p>
                    Technical engineering drawings, CAD files, BoQs, site diaries, and equipment preventive maintenance manuals accessible to authorized project staff.
                  </p>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-100 dark:border-slate-800">
                  <span className="font-bold text-emerald-700 dark:text-emerald-400 block mb-0.5">
                    Level 1: PUBLIC
                  </span>
                  <p>
                    Authorized job vacancy postings, company profile brochures, and public tender announcements.
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="flex items-center gap-3 text-indigo-600 dark:text-indigo-400">
                <ShieldCheck className="w-6 h-6" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Ethiopian Statutory Record Retention Mandate
                </h3>
              </div>

              <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-100 dark:border-slate-800">
                  <h4 className="font-bold text-slate-900 dark:text-white mb-1">
                    Commercial Code of Ethiopia (Art. 72)
                  </h4>
                  <p>
                    Mandates that all commercial enterprises preserve their books of accounts, letters, telegrams, and related vouchers for a minimum of <strong>ten (10) consecutive years</strong> from the date of the last entry.
                  </p>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-100 dark:border-slate-800">
                  <h4 className="font-bold text-slate-900 dark:text-white mb-1">
                    Electronic Signature Proclamation No. 1072/2018
                  </h4>
                  <p>
                    Grants full evidentiary status to digitally signed electronic records. Hash checks and tamper-evident audit logs generated by AGA ERP satisfy statutory legal admissibility in Ethiopian courts.
                  </p>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-100 dark:border-slate-800">
                  <h4 className="font-bold text-slate-900 dark:text-white mb-1">
                    ERA Standard Specifications: As-Built Archiving
                  </h4>
                  <p>
                    Permanent retention of highway alignment plans, bridge structural load calculations, and geotechnical borings for the entire design life of the infrastructure asset (minimum 50 years).
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

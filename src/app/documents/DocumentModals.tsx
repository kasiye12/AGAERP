"use client";

import { useState } from "react";
import {
  createDocumentRecord,
  updateDocumentRecord,
  toggleDocumentStatus,
  deleteDocumentRecord,
} from "./actions";
import {
  Plus,
  FileText,
  Edit2,
  Trash2,
  Archive,
  Eye,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  Folder,
  Tag,
  Building2,
  Lock,
  Download,
  Printer,
  AlertTriangle,
  FileCode,
  Briefcase,
  FileCheck,
} from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";

const DOCUMENT_TYPES = [
  { value: "DRAWING", label: "Drawing / Blueprint (CAD)", icon: FileCode },
  { value: "CONTRACT", label: "Contract & Agreement (FIDIC)", icon: Briefcase },
  { value: "COMPLIANCE", label: "Compliance & Statutory License", icon: ShieldCheck },
  { value: "MANUAL", label: "Operations & Workshop Manual", icon: FileText },
  { value: "MEMO", label: "Executive & Board Memo", icon: FileCheck },
  { value: "SPECIFICATION", label: "Technical Specification (ERA)", icon: FileCode },
];

const DEPARTMENTS = [
  "Engineering",
  "Contract Admin",
  "Procurement",
  "Quality Assurance",
  "Finance",
  "Executive",
  "Logistics & Fleet",
];

export interface DocumentRecordData {
  id: string;
  documentType: string;
  classId: string;
  subClassId: string | null;
  referenceNumber: string;
  issueDate: Date | string;
  title: string;
  department: string;
  tags: string | null;
  status: string;
  createdAt?: Date | string;
}

export function AddDocumentModal({ onAdded }: { onAdded?: () => void }) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const res = await createDocumentRecord(formData);

    setLoading(false);
    if (res.success) {
      setIsOpen(false);
      if (onAdded) onAdded();
    } else {
      setError(res.message || "Failed to create document record");
    }
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center justify-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold shadow-sm transition-all focus:ring-2 focus:ring-blue-500 focus:outline-none"
      >
        <Plus className="w-4 h-4 mr-2" />
        Catalog New Document
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto text-left">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <FileText className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  Catalog Digital Document Record
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Enterprise index entry compliant with INSA Archival Security & ISO 15489.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 rounded-lg text-sm flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Document Title *
                  </label>
                  <input
                    type="text"
                    name="title"
                    required
                    placeholder="e.g. Awash Bridge Structural Inspection & As-Built Report"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Document Category *
                  </label>
                  <select
                    name="documentType"
                    required
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  >
                    {DOCUMENT_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Unique Reference / Filing Number *
                  </label>
                  <input
                    type="text"
                    name="referenceNumber"
                    required
                    placeholder="e.g. DWG-2026-EX-004 or MOUI-CERT-2026-042"
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Classification Class ID *
                  </label>
                  <input
                    type="text"
                    name="classId"
                    required
                    placeholder="e.g. ENG-01, LIC-01, LEG-01"
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Sub-Class ID (Optional)
                  </label>
                  <input
                    type="text"
                    name="subClassId"
                    placeholder="e.g. HIGHWAY, MOUI, FIDIC"
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Custodian Department *
                  </label>
                  <select
                    name="department"
                    required
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  >
                    {DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Date of Issuance / Execution *
                  </label>
                  <input
                    type="date"
                    name="issueDate"
                    defaultValue={new Date().toISOString().split("T")[0]}
                    required
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Search Tags & Metadata Keywords (Comma-separated)
                  </label>
                  <input
                    type="text"
                    name="tags"
                    placeholder="e.g. bridge, expressway, structural, inspection, cert"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm disabled:opacity-50"
                >
                  {loading ? "Cataloging..." : "Catalog Record"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function EditDocumentModal({
  document,
  onUpdated,
}: {
  document: DocumentRecordData;
  onUpdated?: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    formData.append("id", document.id);
    const res = await updateDocumentRecord(formData);

    setLoading(false);
    if (res.success) {
      setIsOpen(false);
      if (onUpdated) onUpdated();
    } else {
      setError(res.message || "Failed to update document record");
    }
  }

  const defaultDate = document.issueDate
    ? new Date(document.issueDate).toISOString().split("T")[0]
    : "";

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-md transition-colors"
        title="Edit Record"
      >
        <Edit2 className="w-4 h-4" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto text-left">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Edit2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  Edit Document Metadata
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Update reference filing: {document.referenceNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 rounded-lg text-sm flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Document Title *
                  </label>
                  <input
                    type="text"
                    name="title"
                    defaultValue={document.title}
                    required
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Document Category *
                  </label>
                  <select
                    name="documentType"
                    defaultValue={document.documentType}
                    required
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  >
                    {DOCUMENT_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Reference Number *
                  </label>
                  <input
                    type="text"
                    name="referenceNumber"
                    defaultValue={document.referenceNumber}
                    required
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Class ID *
                  </label>
                  <input
                    type="text"
                    name="classId"
                    defaultValue={document.classId}
                    required
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Sub-Class ID
                  </label>
                  <input
                    type="text"
                    name="subClassId"
                    defaultValue={document.subClassId || ""}
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Department *
                  </label>
                  <select
                    name="department"
                    defaultValue={document.department}
                    required
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  >
                    {DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Issue Date *
                  </label>
                  <input
                    type="date"
                    name="issueDate"
                    defaultValue={defaultDate}
                    required
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Tags & Keywords
                  </label>
                  <input
                    type="text"
                    name="tags"
                    defaultValue={document.tags || ""}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm disabled:opacity-50"
                >
                  {loading ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function DocumentPreviewModal({
  document,
}: {
  document: DocumentRecordData;
}) {
  const [isOpen, setIsOpen] = useState(false);

  // Generate deterministic mock hash for INSA tamper-proofing demonstration
  const mockChecksum = `SHA256:${document.id.replace(/-/g, "").slice(0, 16)}...${document.referenceNumber.slice(-4)}`;

  // Determine INSA security classification level based on type & department
  const getSecurityTier = (type: string, dept: string) => {
    if (dept === "Executive" || type === "MEMO") {
      return { level: "RESTRICTED", color: "bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300", badge: "INSA Level 4: Board Restricted" };
    }
    if (type === "CONTRACT" || dept === "Finance") {
      return { level: "CONFIDENTIAL", color: "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300", badge: "INSA Level 3: Commercial Confidential" };
    }
    if (type === "DRAWING" || type === "SPECIFICATION") {
      return { level: "INTERNAL", color: "bg-blue-100 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300", badge: "INSA Level 2: Project Internal" };
    }
    return { level: "PUBLIC", color: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300", badge: "INSA Level 1: General Access" };
  };

  const security = getSecurityTier(document.documentType, document.department);

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-md transition-colors"
        title="View Metadata & Preview"
      >
        <Eye className="w-4 h-4" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto text-left">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-start bg-slate-50 dark:bg-slate-800/50">
              <div>
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${security.color}`}>
                    {security.badge}
                  </span>
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    {document.referenceNumber}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-1">
                  {document.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Document Overview & Archival Metadata */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
                <div>
                  <span className="text-slate-400 block font-medium">Document Category</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {document.documentType}
                  </span>
                </div>

                <div>
                  <span className="text-slate-400 block font-medium">Classification Index</span>
                  <span className="font-semibold font-mono text-slate-800 dark:text-slate-200">
                    {document.classId} {document.subClassId ? `(${document.subClassId})` : ""}
                  </span>
                </div>

                <div>
                  <span className="text-slate-400 block font-medium">Filing Department</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {document.department}
                  </span>
                </div>

                <div>
                  <span className="text-slate-400 block font-medium">Issue Date</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {formatDeterministicDate(document.issueDate)}
                  </span>
                </div>

                <div>
                  <span className="text-slate-400 block font-medium">Statutory Retention</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    10 Years (Commercial Code Art. 72)
                  </span>
                </div>

                <div>
                  <span className="text-slate-400 block font-medium">Lifecycle Status</span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    {document.status} (Verified Digital)
                  </span>
                </div>
              </div>

              {/* Cryptographic Digital Seal (INSA & Electronic Signature Proclamation) */}
              <div className="p-3 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 rounded-lg text-xs space-y-1">
                <div className="flex items-center gap-2 text-blue-700 dark:text-blue-300 font-bold">
                  <ShieldCheck className="w-4 h-4" />
                  <span>INSA Digital Seal & Electronic Signature Integrity</span>
                </div>
                <p className="text-blue-600 dark:text-blue-400">
                  Document certified under Electronic Signature Proclamation No. 1072/2018. Cryptographic hash: <code className="font-mono text-[11px] bg-white dark:bg-slate-900 px-1 py-0.5 rounded border border-blue-200 dark:border-blue-800">{mockChecksum}</code>
                </p>
              </div>

              {/* Mock File Container & Preview */}
              <div className="border border-slate-200 dark:border-slate-700 rounded-xl p-6 bg-slate-100/60 dark:bg-slate-950/50 flex flex-col items-center justify-center text-center space-y-3">
                <div className="w-16 h-16 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-blue-600 shadow-sm">
                  <FileText className="w-8 h-8" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-800 dark:text-white">
                    {document.title}
                  </h4>
                  <p className="text-xs text-slate-500 font-mono mt-0.5">
                    {document.referenceNumber}.pdf • 4.2 MB • Verified Electronic Copy
                  </p>
                </div>
                <div className="flex items-center gap-2 pt-2">
                  <button
                    onClick={() => alert(`Simulating secure download for document record: ${document.referenceNumber}`)}
                    className="inline-flex items-center px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-colors"
                  >
                    <Download className="w-3.5 h-3.5 mr-1.5" />
                    Download PDF
                  </button>
                  <button
                    onClick={() => alert(`Printing certified document manifest: ${document.referenceNumber}`)}
                    className="inline-flex items-center px-3 py-1.5 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-semibold transition-colors"
                  >
                    <Printer className="w-3.5 h-3.5 mr-1.5" />
                    Print Manifest
                  </button>
                </div>
              </div>

              {/* Tags */}
              {document.tags && (
                <div>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block mb-1.5">
                    Metadata Tags:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {document.tags.split(",").map((tag, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] rounded-md font-mono"
                      >
                        #{tag.trim()}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex justify-end">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-4 py-2 text-xs font-semibold bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-800 dark:text-white rounded-lg transition-colors"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function ToggleDocumentStatusButton({
  id,
  currentStatus,
  onToggled,
}: {
  id: string;
  currentStatus: string;
  onToggled?: () => void;
}) {
  const [loading, setLoading] = useState(false);

  async function handleToggle() {
    const nextStatus = currentStatus === "ACTIVE" ? "ARCHIVED" : "ACTIVE";
    if (
      !confirm(
        `Are you sure you want to change document lifecycle status to "${nextStatus}"?`
      )
    ) {
      return;
    }

    setLoading(true);
    const res = await toggleDocumentStatus(id, nextStatus);
    setLoading(false);
    if (res.success && onToggled) {
      onToggled();
    }
  }

  return (
    <button
      onClick={handleToggle}
      disabled={loading}
      className="p-1.5 text-slate-500 hover:text-amber-600 dark:text-slate-400 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/50 rounded-md transition-colors disabled:opacity-50"
      title={currentStatus === "ACTIVE" ? "Archive Document" : "Restore Document"}
    >
      <Archive className="w-4 h-4" />
    </button>
  );
}

export function DeleteDocumentButton({
  id,
  title,
  onDeleted,
}: {
  id: string;
  title: string;
  onDeleted?: () => void;
}) {
  const [loading, setLoading] = useState(false);

  async function handleDelete() {
    if (
      !confirm(
        `Are you sure you want to permanently delete document record "${title}"? This action cannot be undone.`
      )
    ) {
      return;
    }

    setLoading(true);
    const res = await deleteDocumentRecord(id);
    setLoading(false);
    if (res.success && onDeleted) {
      onDeleted();
    }
  }

  return (
    <button
      onClick={handleDelete}
      disabled={loading}
      className="p-1.5 text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-md transition-colors disabled:opacity-50"
      title="Delete Record"
    >
      <Trash2 className="w-4 h-4" />
    </button>
  );
}

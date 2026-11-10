"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Search,
  CheckCircle2,
  AlertTriangle,
  QrCode,
  Lock,
  Copy,
  Check,
  Building2,
  Calendar,
  Layers,
  FileText,
  ExternalLink,
  ArrowRight,
  Printer,
  Sparkles,
} from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { verifyDocumentReference, VerificationLookupResult } from "./actions";

export function DocumentVerifyClient({
  initialRef = "",
  initialToken = "",
}: {
  initialRef?: string;
  initialToken?: string;
}) {
  const [searchTerm, setSearchTerm] = useState(initialRef);
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<VerificationLookupResult | null>(null);
  const [notFoundQuery, setNotFoundQuery] = useState<string | null>(null);
  const [copiedHash, setCopiedHash] = useState(false);
  const companySettings = useCompanySettings();

  const performVerification = (queryToVerify: string) => {
    if (!queryToVerify.trim()) return;
    setNotFoundQuery(null);

    startTransition(async () => {
      const res = await verifyDocumentReference(queryToVerify.trim());
      if (res.found) {
        setResult(res as VerificationLookupResult);
        setNotFoundQuery(null);
      } else {
        setResult(null);
        setNotFoundQuery(queryToVerify.trim());
      }
    });
  };

  useEffect(() => {
    if (initialRef) {
      performVerification(initialRef);
    }
  }, [initialRef]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performVerification(searchTerm);
  };

  const copyHash = (hash: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(hash);
      setCopiedHash(true);
      setTimeout(() => setCopiedHash(false), 2000);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Hero Header */}
      <div className="text-center space-y-2 py-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-xs font-bold shadow-2xs">
          <ShieldCheck className="w-4 h-4 text-blue-600" />
          <span>{companySettings.companyNameEn} • DOCUMENT VALIDATION ENGINE</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
          Official Document Authenticity & Integrity Ledger
        </h1>
        <p className="text-xs text-slate-600 dark:text-slate-400 max-w-xl mx-auto">
          Scan the QR code or enter the Reference Number from any official document, laboratory certificate,
          take-off measurement sheet, invoice, or voucher to verify its authenticity on the ERP ledger.
        </p>
      </div>

      {/* Search Input Box */}
      <div className="p-4 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl space-y-3">
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Enter Document Ref (e.g. MS-2026-0001, QC-2026-0001, IPC-009, INV/2026/0001)..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-mono font-semibold"
            />
          </div>
          <button
            type="submit"
            disabled={isPending || !searchTerm.trim()}
            className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-50 transition-colors shadow-sm flex items-center justify-center gap-1.5 shrink-0"
          >
            {isPending ? (
              <span>Verifying Ledger...</span>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                <span>Verify Document</span>
              </>
            )}
          </button>
        </form>

        {/* Quick Sample Prompts */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] pt-1">
          <span className="text-slate-400 font-medium">Quick Verify Examples:</span>
          {["MS-2026-0001", "MS-2026-0004", "QC-2026-0001", "QC-2026-0004", "PAY-AW-001"].map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => {
                setSearchTerm(sample);
                performVerification(sample);
              }}
              className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-950 font-mono text-[10px] transition-colors"
            >
              {sample}
            </button>
          ))}
        </div>
      </div>

      {/* VERIFIED SUCCESS CARD */}
      {result && (
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border-2 border-emerald-500/80 shadow-2xl space-y-5 relative overflow-hidden animate-in fade-in zoom-in-95 duration-200">
          {/* Top Banner */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-emerald-100 dark:border-emerald-950">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-emerald-100 dark:bg-emerald-950 text-emerald-600 rounded-2xl border border-emerald-300 dark:border-emerald-800 shrink-0">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                    AUTHENTIC DOCUMENT VERIFIED
                  </span>
                  <span className="text-xs text-slate-500 font-mono">
                    {result.securityToken}
                  </span>
                </div>
                <h2 className="text-lg font-black text-slate-900 dark:text-white mt-1">
                  {result.title}
                </h2>
                <div className="text-xs text-slate-500">
                  {result.documentType}
                </div>
              </div>
            </div>

            <CompanyLogo size={56} className="h-14 w-auto object-contain hidden sm:block" />
          </div>

          {/* Key Document Details Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-bold">
                Reference Number
              </span>
              <span className="font-mono font-bold text-blue-700 dark:text-blue-400 text-sm">
                {result.referenceNumber}
              </span>
            </div>

            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-bold">
                Issue Date
              </span>
              <span className="font-bold text-slate-900 dark:text-white">
                {formatDeterministicDate(result.issueDate)}{" "}
                {result.dateEth && `(${result.dateEth})`}
              </span>
            </div>

            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-bold">
                Project / Facility
              </span>
              <span className="font-semibold text-slate-900 dark:text-white">
                {result.projectName || result.projectCode || "Enterprise Wide"}
              </span>
            </div>

            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-bold">
                Certification Status
              </span>
              <span className="inline-flex items-center gap-1 font-bold text-emerald-600 dark:text-emerald-400">
                <Check className="w-3.5 h-3.5" /> {result.status.replace("_", " ")}
              </span>
            </div>

            {result.totalValuation !== undefined && (
              <div className="col-span-2">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">
                  Certified Financial Valuation
                </span>
                <span className="font-mono font-black text-base text-emerald-600 dark:text-emerald-400">
                  {result.totalValuation.toLocaleString()} ETB
                </span>
              </div>
            )}

            {result.department && (
              <div className="col-span-2">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">
                  Issuing Department
                </span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {result.department}
                </span>
              </div>
            )}
          </div>

          {/* Notes or Signatories */}
          {result.signatories && result.signatories.length > 0 && (
            <div className="p-3 bg-blue-50/50 dark:bg-blue-950/30 rounded-xl border border-blue-200 dark:border-blue-900 text-xs space-y-1">
              <div className="font-bold text-blue-900 dark:text-blue-200">
                Authorized Signatories & Endorsements:
              </div>
              <ul className="list-disc list-inside text-slate-700 dark:text-slate-300 text-[11px] space-y-0.5">
                {result.signatories.map((sig, idx) => (
                  <li key={idx}>{sig}</li>
                ))}
              </ul>
            </div>
          )}

          {result.notes && (
            <div className="text-xs text-slate-500 italic bg-slate-50 dark:bg-slate-800/40 p-2.5 rounded-lg">
              "{result.notes}"
            </div>
          )}

          {/* Cryptographic SHA-256 Checksum Proof */}
          <div className="p-3 rounded-xl bg-slate-900 text-slate-200 text-xs space-y-1.5 font-mono">
            <div className="flex items-center justify-between text-[11px] text-slate-400 font-sans">
              <span className="flex items-center gap-1.5 font-bold text-emerald-400">
                <Lock className="w-3.5 h-3.5" />
                <span>SHA-256 Cryptographic Checksum</span>
              </span>
              <span>Algorithm: SHA-256 / AGA-LEDGER-V1</span>
            </div>
            <div className="flex items-center justify-between gap-2 p-2 bg-slate-950 rounded-lg border border-slate-800 text-[11px] text-emerald-400 break-all">
              <span>{result.sha256Hash}</span>
              <button
                type="button"
                onClick={() => copyHash(result.sha256Hash)}
                className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] shrink-0 font-sans flex items-center gap-1"
              >
                {copiedHash ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
            <div className="text-[10px] text-slate-500 pt-1 font-sans">
              Verified on {formatDeterministicDate(result.timestamp)} • Integrity verified against active database record.
            </div>
          </div>
        </div>
      )}

      {/* NOT FOUND / UNVERIFIED WARNING */}
      {notFoundQuery && (
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border-2 border-red-500 shadow-xl space-y-4 animate-in fade-in zoom-in-95 duration-200">
          <div className="flex items-start gap-3">
            <div className="p-3 bg-red-100 dark:bg-red-950 text-red-600 rounded-2xl border border-red-300 dark:border-red-900 shrink-0">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300 border border-red-300 dark:border-red-800">
                UNVERIFIED / UNRECOGNIZED DOCUMENT
              </div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white mt-1">
                No official record matching "{notFoundQuery}"
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                The reference number entered does not match any authenticated record in the {companySettings.companyNameEn} ERP repository.
                Please ensure you entered the exact reference number from the document header.
              </p>
            </div>
          </div>

          <div className="p-3 bg-amber-50 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-300 space-y-1">
            <div className="font-bold">Security Advisory:</div>
            <div>
              If you hold a physical paper claiming to be verified by {companySettings.companyNameEn} with this reference,
              please contact the Document Control & Quality Assurance Directorate ({companySettings.email}) to verify authenticity.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

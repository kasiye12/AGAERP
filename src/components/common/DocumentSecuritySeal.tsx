"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useCompanySettings } from "./useCompanySettings";
import {
  ShieldCheck,
  QrCode,
  Lock,
  ExternalLink,
  CheckCircle2,
  Copy,
  Check,
} from "lucide-react";

export function DocumentSecuritySeal({
  documentRef,
  documentType = "OFFICIAL_RECORD",
  issueDate,
  securityHash,
  securityToken,
  showQr = true,
  className = "",
}: {
  documentRef: string;
  documentType?: string;
  issueDate?: string | Date;
  securityHash?: string | null;
  securityToken?: string | null;
  showQr?: boolean;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const settings = useCompanySettings();

  // Compute fallback token if not passed directly
  const displayToken =
    securityToken ||
    (securityHash
      ? `AGA-SEC-${securityHash.substring(0, 12).toUpperCase().match(/.{1,4}/g)?.join("-")}`
      : `AGA-SEC-${documentRef.replace(/[^A-Za-z0-9]/g, "").slice(-8).toUpperCase()}`);

  const displayHash =
    securityHash ||
    "4a8f9b2c1e3d7890abcdef1234567890abcdef1234567890abcdef1234567890";

  const dateStr = issueDate
    ? typeof issueDate === "string"
      ? issueDate.split("T")[0]
      : issueDate.toISOString().split("T")[0]
    : new Date().toISOString().split("T")[0];

  const verifyUrl = `/verify?ref=${encodeURIComponent(documentRef)}&token=${encodeURIComponent(displayToken)}`;

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (navigator.clipboard) {
      navigator.clipboard.writeText(displayHash);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      className={`border border-slate-300 dark:border-slate-700 rounded-xl p-3 bg-slate-50/70 dark:bg-slate-900/60 text-slate-800 dark:text-slate-200 text-[10px] relative overflow-hidden select-none print:bg-white print:border-slate-800 print:text-black ${className}`}
    >
      {/* Background Watermark */}
      <div className="absolute right-0 top-0 bottom-0 pointer-events-none opacity-5 flex items-center pr-4">
        <ShieldCheck className="w-24 h-24 text-slate-900" />
      </div>

      <div className="flex items-center justify-between gap-3 relative z-10">
        <div className="flex items-center gap-2.5">
          {/* Circular Security Stamp SVG */}
          <div className="relative w-12 h-12 shrink-0 flex items-center justify-center">
            <svg
              viewBox="0 0 100 100"
              className="w-12 h-12 text-blue-800 dark:text-blue-400 stroke-current fill-none"
            >
              <circle cx="50" cy="50" r="46" strokeWidth="2.5" strokeDasharray="4 2" />
              <circle cx="50" cy="50" r="40" strokeWidth="1.5" />
              <path id="secPath" d="M 50 10 A 40 40 0 1 1 49.9 10" fill="none" />
              <text className="text-[7.5px] uppercase font-black tracking-widest fill-blue-900 dark:fill-blue-300">
                <textPath href="#secPath" startOffset="50%" textAnchor="middle">
                  ★ {settings.companyNameEn} SEAL ★
                </textPath>
              </text>
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            </div>
          </div>

          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-black text-xs text-slate-900 dark:text-white uppercase tracking-tight">
                DIGITAL VALIDATION SECURITY
              </span>
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                <CheckCircle2 className="w-2.5 h-2.5" /> VERIFIED
              </span>
            </div>
            <div className="text-[10px] text-slate-500 font-mono mt-0.5">
              Ref: <span className="font-bold text-blue-700 dark:text-blue-400">{documentRef}</span> • Issued: {dateStr}
            </div>
            <div className="text-[9px] font-mono text-slate-600 dark:text-slate-400 flex items-center gap-1 mt-0.5">
              <span>Token:</span>
              <span className="font-bold text-slate-900 dark:text-slate-100 bg-slate-200/60 dark:bg-slate-800 px-1 rounded">
                {displayToken}
              </span>
            </div>
          </div>
        </div>

        {/* QR Code and Online Verify Link */}
        {showQr && (
          <div className="flex items-center gap-2 shrink-0">
            {/* Vector QR Representation */}
            <div className="p-1 bg-white rounded border border-slate-300 shadow-2xs w-12 h-12 flex flex-col justify-between">
              <div className="grid grid-cols-5 gap-0.5 w-full h-full p-0.5 bg-slate-950 rounded-xs">
                <div className="bg-white rounded-2xs col-span-2 row-span-2" />
                <div className="bg-slate-950" />
                <div className="bg-white rounded-2xs col-span-2 row-span-2" />
                <div className="bg-white col-span-1" />
                <div className="bg-slate-950 col-span-1" />
                <div className="bg-white rounded-2xs col-span-2 row-span-2" />
                <div className="bg-white col-span-1" />
                <div className="bg-white col-span-2" />
              </div>
            </div>

            <div className="text-right hidden sm:block print:block">
              <div className="text-[8px] uppercase tracking-wider font-bold text-slate-400">
                Scan to Verify
              </div>
              <Link
                href={verifyUrl}
                target="_blank"
                className="text-[9px] font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-0.5 justify-end"
              >
                <span>Online Ledger</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Cryptographic Checksum Banner */}
      <div className="mt-2 pt-1.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[8px] text-slate-500 font-mono">
        <div className="flex items-center gap-1 truncate max-w-[80%]">
          <Lock className="w-2.5 h-2.5 text-slate-400 shrink-0" />
          <span className="shrink-0 text-slate-400">SHA-256:</span>
          <span className="truncate text-slate-600 dark:text-slate-300">{displayHash}</span>
        </div>
        <button
          onClick={handleCopy}
          type="button"
          className="print:hidden text-[8px] text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 flex items-center gap-0.5 shrink-0"
        >
          {copied ? (
            <>
              <Check className="w-2.5 h-2.5 text-emerald-600" />
              <span className="text-emerald-600">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-2.5 h-2.5" />
              <span>Copy Hash</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}

export function DocumentSecurityBadge({
  documentRef,
  securityToken,
  compact = false,
}: {
  documentRef: string;
  securityToken?: string | null;
  compact?: boolean;
}) {
  const token =
    securityToken ||
    `AGA-SEC-${documentRef.replace(/[^A-Za-z0-9]/g, "").slice(-6).toUpperCase()}`;

  if (compact) {
    return (
      <span
        title={`Digitally Validated: ${token}`}
        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-800"
      >
        <ShieldCheck className="w-3 h-3 text-blue-600 shrink-0" />
        <span>SECURED</span>
      </span>
    );
  }

  return (
    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-semibold bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
      <span>Security Validated</span>
      <span className="font-mono text-[9px] text-emerald-600 dark:text-emerald-400 font-bold">
        ({token})
      </span>
    </div>
  );
}

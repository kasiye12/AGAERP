import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ShieldAlert,
  Lock,
  ArrowLeft,
  AlertTriangle,
  History,
  FileCheck,
  CheckCircle2,
} from "lucide-react";
import {
  verifyCheckPrintEligibility,
  getCheckTemplates,
  getBankCheckById,
} from "@/app/finance/checks/actions";
import { PrintCheckClientView } from "./PrintCheckClientView";

export const metadata = {
  title: "Secure Check Printing • TNT ERP",
  description: "Secure check printing portal with server-side authorization enforcement.",
};

export default async function SecureCheckPrintPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ authToken?: string }>;
}) {
  const { id } = await params;
  const { authToken } = await searchParams;

  // Strict Server-Side Eligibility & Security Check
  const verification = await verifyCheckPrintEligibility(id, authToken);

  // If check record doesn't exist at all
  if (!verification.check) {
    notFound();
  }

  const check = verification.check;

  // =========================================================================
  // SERVER SECURITY LOCKDOWN: ACCESS DENIED IF INELIGIBLE
  // =========================================================================
  if (!verification.eligible) {
    return (
      <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col items-center justify-center p-4 sm:p-6">
        <div className="max-w-lg w-full bg-slate-800/90 border border-rose-500/30 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 text-center">
          {/* Red Security Shield */}
          <div className="w-16 h-16 rounded-2xl bg-rose-950/60 border border-rose-500/40 text-rose-500 mx-auto flex items-center justify-center shadow-lg">
            <ShieldAlert className="w-9 h-9" />
          </div>

          <div>
            <span className="text-[10px] font-mono font-bold tracking-widest uppercase bg-rose-500/20 text-rose-400 border border-rose-500/30 px-3 py-1 rounded-full">
              SECURITY LOCK ENFORCED
            </span>
            <h1 className="text-xl font-black text-white mt-3">
              Check Printing Authorization Required
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              የቼክ ህትመት በደህንነት ቁጥጥር ሥርዓት ተከልክሏል
            </p>
          </div>

          {/* Security Explanation */}
          <div className="p-4 bg-slate-900/80 rounded-2xl border border-slate-700/80 text-left text-xs space-y-2">
            <div className="flex items-center gap-2 text-rose-400 font-bold">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{verification.reason}</span>
            </div>

            <div className="pt-2 border-t border-slate-800 grid grid-cols-2 gap-2 text-[11px] text-slate-400">
              <div>
                <span className="text-slate-500 block">Check Number:</span>
                <span className="font-mono font-bold text-white">№ {check.checkNumber}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Current Status:</span>
                <span className="font-bold text-amber-400">{check.status}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Payee:</span>
                <span className="font-bold text-white uppercase truncate block">
                  {check.payeeName}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Amount:</span>
                <span className="font-mono font-bold text-blue-400">
                  ETB {Number(check.amount).toLocaleString()}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Total Prints Recorded:</span>
                <span className="font-mono font-bold text-white">{check.printCount} time(s)</span>
              </div>
              <div>
                <span className="text-slate-500 block">Originally Printed At:</span>
                <span className="text-slate-300">
                  {check.firstPrintedAt || check.lastPrintedAt
                    ? new Date((check.firstPrintedAt || check.lastPrintedAt)!).toLocaleDateString("en-GB")
                    : "Not recorded"}
                </span>
              </div>
            </div>
          </div>

          <div className="text-[11px] text-slate-400 text-left leading-relaxed">
            🛡️ <strong>Anti-Fraud Policy:</strong> Physical checks can only be printed once. To prevent duplicate payment leaves, subsequent print attempts are blocked by the server kernel. An authorized administrator must review and approve a Reprint Request before this leaf can be reprinted.
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link
              href="/finance/checks"
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs font-bold text-slate-300 hover:text-white bg-slate-700 hover:bg-slate-600 transition-all flex items-center justify-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Return to Check Register</span>
            </Link>

            <Link
              href={`/finance/checks?requestReprint=${check.id}`}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider text-white bg-amber-600 hover:bg-amber-700 transition-all shadow-md flex items-center justify-center gap-1.5"
            >
              <Lock className="w-4 h-4" />
              <span>Request Reprint Authorization</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // AUTHORIZED PRINT SESSION
  // =========================================================================
  const allTemplates = await getCheckTemplates();

  // Find template: check's assigned template or bank default or first available
  const defaultTemplate =
    allTemplates.find((t) => t.id === check.templateId) ||
    allTemplates.find((t) => t.bankName === check.bankAccount?.bankName && t.isDefault) ||
    allTemplates[0];

  return (
    <PrintCheckClientView
      check={check}
      templates={allTemplates}
      defaultTemplate={defaultTemplate}
      isReprint={verification.isReprint || false}
      authToken={verification.authToken || null}
      watermarkText={verification.watermarkText || null}
    />
  );
}

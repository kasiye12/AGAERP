import React from "react";
import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  ShieldAlert,
  Lock,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  Building2,
  Layers,
  HelpCircle,
} from "lucide-react";
import {
  getUserPermittedModules,
  ENTERPRISE_MODULES_MAP,
} from "@/lib/rbac";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { getCompanySettings } from "@/lib/companySettings";

export const dynamic = "force-dynamic";

export default async function UnauthorizedPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; module?: string }>;
}) {
  const company = await getCompanySettings();
  const session = await getServerSession(authOptions);
  const params = await searchParams;

  const attemptedPath = params?.from || "Restricted System Route";
  const moduleKey = params?.module || "ENTERPRISE_MODULE";

  const user = session?.user;
  const userModules = getUserPermittedModules(user as any);

  const moduleMeta = ENTERPRISE_MODULES_MAP[moduleKey] || {
    name: moduleKey.replace(/_/g, " "),
    nameAmharic: "የድርጅት ሞጁል",
    shortCode: "SYS",
    color: "rose",
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center p-4 sm:p-6 text-white relative overflow-hidden">
      {/* Ambient background glows */}
      <div className="absolute top-1/4 left-1/3 w-96 h-96 bg-rose-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/3 w-96 h-96 bg-amber-600/10 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-xl w-full bg-slate-900/90 border border-slate-800 rounded-3xl p-6 sm:p-10 shadow-2xl backdrop-blur-xl relative z-10 text-center">
        {/* Company Header */}
        <div className="flex items-center justify-center gap-3 mb-6">
          <CompanyLogo size={42} showRing />
          <div className="text-left">
            <div className="text-sm font-black tracking-wider text-white">
              {company.companyNameEn}
            </div>
            <div className="text-[10px] text-slate-400 font-mono tracking-widest uppercase">
              Security &amp; Segregation of Duties (SoD) Engine
            </div>
          </div>
        </div>

        {/* Lock Icon */}
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-tr from-rose-600 to-amber-500 shadow-xl shadow-rose-600/20 mb-6">
          <Lock className="w-10 h-10 text-white" />
        </div>

        {/* Bilingual Title */}
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight mb-2">
          Module Access Restricted
        </h1>
        <p className="text-sm font-semibold text-rose-400 mb-4">
          የሞጁል መዳረሻ ተገድቧል • ፍቃድ የለዎትም
        </p>

        {/* Policy Description */}
        <p className="text-xs sm:text-sm text-slate-300 mb-6 leading-relaxed">
          Under company <strong>Role-Based Access Control (RBAC)</strong> and ISO Segregation of Duties (SoD) policies, your current corporate role does not have authorization to view this module.
        </p>

        {/* Diagnostic Meta Block */}
        <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800/80 text-left space-y-3 mb-6">
          <div className="flex items-center justify-between text-xs border-b border-slate-800 pb-2">
            <span className="text-slate-400 font-medium">Attempted Route:</span>
            <span className="font-mono text-rose-300 font-semibold truncate max-w-[240px]">
              {attemptedPath}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs border-b border-slate-800 pb-2">
            <span className="text-slate-400 font-medium">Active User / Role:</span>
            <span className="font-semibold text-white">
              {user?.name || "Anonymous"} •{" "}
              <span className="text-indigo-400 font-bold">
                {(user as any)?.role || "General Staff"}
              </span>
            </span>
          </div>

          <div className="text-xs pt-1">
            <div className="text-slate-400 font-medium mb-1.5 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-indigo-400" />
              <span>Your Authorized Modules ({userModules.length}):</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {userModules.length > 0 ? (
                userModules.map((m) => {
                  const info = ENTERPRISE_MODULES_MAP[m];
                  return (
                    <span
                      key={m}
                      className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-950/60 text-indigo-300 border border-indigo-800/60"
                    >
                      ✓ {info?.name || m}
                    </span>
                  );
                })
              ) : (
                <span className="text-[10px] text-slate-500 italic">
                  No operational modules assigned. Contact administrator.
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-indigo-600/30 transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Authorized Dashboard</span>
          </Link>
          <Link
            href="/help"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs border border-slate-700 transition-all"
          >
            <HelpCircle className="w-4 h-4 text-slate-400" />
            <span>Request Role Permission</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

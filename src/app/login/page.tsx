"use client";

import React, { useState, useMemo } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { NetworkStatusBadge } from "@/components/common/NetworkStatusBadge";
import { gregorianToEthiopian, getEthiopianPayrollMonthName } from "@/lib/ethiopianCalendar";
import {
  ShieldCheck,
  User,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  HardHat,
  Package,
  DollarSign,
  Users,
  Shield,
  Loader2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Calendar,
  Building2,
  AlertCircle,
  KeyRound,
} from "lucide-react";

interface QuickRoleProfile {
  username: string;
  name: string;
  roleTitle: string;
  group: "EXEC" | "HR_FIN" | "OPS";
}

const QUICK_ROLE_PROFILES: QuickRoleProfile[] = [
  { username: "admin", name: "System Admin", roleTitle: "System Administrator", group: "EXEC" },
  { username: "ermias", name: "Ermias Assefa", roleTitle: "Commercial Director", group: "EXEC" },
  { username: "chala", name: "Chala Bekele", roleTitle: "Finance Director (CFO)", group: "HR_FIN" },
  { username: "kasiye", name: "Kasiye", roleTitle: "HR Director", group: "HR_FIN" },
  { username: "sara", name: "Sara Tadesse", roleTitle: "Senior Accountant", group: "HR_FIN" },
  { username: "alazar", name: "Alazar Mengistu", roleTitle: "Chief Internal Auditor", group: "HR_FIN" },
  { username: "abebe", name: "Abebe Kebede", roleTitle: "Project Manager", group: "OPS" },
  { username: "tariku", name: "Tariku Tesfaye", roleTitle: "Resident Engineer", group: "OPS" },
  { username: "tigist", name: "Tigist Haile", roleTitle: "Site Storekeeper", group: "OPS" },
];

export default function LoginPage() {
  const companySettings = useCompanySettings();
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [showSupportTip, setShowSupportTip] = useState(false);
  const [showRoleDrawer, setShowRoleDrawer] = useState(false);
  const [roleGroup, setRoleGroup] = useState<"ALL" | "EXEC" | "HR_FIN" | "OPS">("ALL");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const ethDateLabel = useMemo(() => {
    try {
      const eth = gregorianToEthiopian(new Date());
      return `${getEthiopianPayrollMonthName(eth.month)} ${eth.day}, ${eth.year} ዓ.ም`;
    } catch {
      return "";
    }
  }, []);

  const handleLogin = async (
    e?: React.FormEvent,
    customUser?: string,
    customPass?: string
  ) => {
    if (e) e.preventDefault();
    setError("");
    setIsSubmitting(true);

    const loginUser = (customUser ?? username).trim();
    const loginPass = customPass ?? password;

    if (!loginUser || !loginPass) {
      setError("Please enter both your username and password.");
      setIsSubmitting(false);
      return;
    }

    try {
      const res = await signIn("credentials", {
        username: loginUser,
        password: loginPass,
        redirect: false,
      });

      if (res?.error) {
        setError(
          "Authentication failed. Verify your username and password, or confirm your account is active."
        );
        setIsSubmitting(false);
        return;
      }

      let target = "/";
      if (typeof window !== "undefined") {
        const cb = new URLSearchParams(window.location.search).get("callbackUrl");
        if (cb && cb.startsWith("/") && !cb.startsWith("//")) {
          target = cb;
        }
      }
      router.push(target);
      router.refresh();
    } catch {
      setError("Unable to reach the authentication service. Please try again.");
      setIsSubmitting(false);
    }
  };

  const handleQuickRoleSelect = (profile: QuickRoleProfile, autoSignIn: boolean) => {
    const pass = profile.username === "admin" ? "admin123" : "password123";
    setUsername(profile.username);
    setPassword(pass);
    setError("");
    if (autoSignIn) {
      handleLogin(undefined, profile.username, pass);
    }
  };

  const filteredRoles = QUICK_ROLE_PROFILES.filter(
    (r) => roleGroup === "ALL" || r.group === roleGroup
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between relative overflow-hidden">
      {/* Subtle Enterprise Grid & Architectural Backdrop */}
      <div
        className="pointer-events-none fixed inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #94a3b8 1px, transparent 1px), linear-gradient(to bottom, #94a3b8 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-48 -left-40 w-[30rem] h-[30rem] rounded-full bg-blue-600/12 blur-3xl" />
        <div className="absolute -bottom-48 -right-40 w-[30rem] h-[30rem] rounded-full bg-indigo-600/10 blur-3xl" />
      </div>

      {/* Top Enterprise Bar */}
      <header className="relative z-10 w-full border-b border-slate-800/80 bg-slate-950/70 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <CompanyLogo size={38} showRing />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm sm:text-base font-bold tracking-tight text-white truncate">
                  {companySettings.companyNameEn}
                </span>
                <span className="hidden md:inline-flex items-center px-2 py-0.5 rounded bg-blue-500/15 text-blue-300 border border-blue-500/25 font-mono text-[10px] font-semibold">
                  ENTERPRISE ERP
                </span>
              </div>
              {companySettings.companyNameAm && (
                <span className="text-[11px] text-amber-400/90 font-semibold block truncate">
                  {companySettings.companyNameAm}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {ethDateLabel && (
              <div className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-[11px] text-slate-300 font-medium">
                <Calendar className="w-3.5 h-3.5 text-amber-400" />
                <span>{ethDateLabel}</span>
              </div>
            )}
            <NetworkStatusBadge />
            <Link
              href="/verify"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-200 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-700/80 transition-colors"
              title="Verify official QR-signed documents"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Verify Document</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Split Workspace */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-6 py-8 lg:py-12">
        <div className="max-w-6xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Column: Corporate Identity & Suite Architecture */}
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/25 text-[11px] font-semibold">
                <Building2 className="w-3.5 h-3.5 text-amber-400" />
                <span>{companySettings.grade || "Grade 1 General Contractor"}</span>
                {companySettings.showIsoBadges !== false && (
                  <>
                    <span className="text-slate-600">&bull;</span>
                    <span className="font-mono">ISO 9001:2015</span>
                  </>
                )}
              </div>

              <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white leading-[1.15]">
                Unified Construction Operations &amp; Financial Governance
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed max-w-xl">
                Centralized enterprise resource planning engineered for Ethiopian contracting standards—integrating site engineering, IFRS accounting, MoF inventory control, and statutory payroll compliance.
              </p>
            </div>

            {/* 4 Core ERP Pillars */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800/90 space-y-1.5">
                <div className="flex items-center gap-2 text-blue-400">
                  <HardHat className="w-4 h-4" />
                  <span className="text-xs font-bold text-white">Engineering &amp; Projects</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  BOQ tracking, FIDIC IPCs, site daily diary, QC labs, and joint measurements.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800/90 space-y-1.5">
                <div className="flex items-center gap-2 text-emerald-400">
                  <DollarSign className="w-4 h-4" />
                  <span className="text-xs font-bold text-white">Finance &amp; IFRS Ledger</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Double-entry GL journals, check printing, AP/AR, VAT &amp; WHT declarations.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800/90 space-y-1.5">
                <div className="flex items-center gap-2 text-amber-400">
                  <Package className="w-4 h-4" />
                  <span className="text-xs font-bold text-white">Supply Chain &amp; Assets</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  MoF Model 19–23 store vouchers, procurement workflows, and heavy equipment logs.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800/90 space-y-1.5">
                <div className="flex items-center gap-2 text-purple-400">
                  <Users className="w-4 h-4" />
                  <span className="text-xs font-bold text-white">HR &amp; Ethiopian Payroll</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Schedule &apos;A&apos; PAYE tax, POEPA pension, retirement alerts, and daily manpower.
                </p>
              </div>
            </div>

            {/* Governance Badges */}
            <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900/80 border border-slate-800">
                <Shield className="w-3.5 h-3.5 text-emerald-400" />
                Role-Based Access Control (RBAC)
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900/80 border border-slate-800">
                <CheckCircle2 className="w-3.5 h-3.5 text-blue-400" />
                Immutable Audit Trail
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900/80 border border-slate-800">
                <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                Multi-Tier Workflow Sign-Off
              </span>
            </div>
          </div>

          {/* Right Column: Clean Corporate Sign-In Card */}
          <div className="lg:col-span-6 w-full max-w-md mx-auto lg:ml-auto">
            <div className="bg-slate-900/95 backdrop-blur-xl rounded-3xl p-7 sm:p-8 shadow-2xl border border-slate-800 space-y-6">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-blue-400">
                    Authorized Portal Sign-In
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Encrypted Session
                  </span>
                </div>
                <h2 className="text-2xl font-black text-white tracking-tight">
                  Sign in to your account
                </h2>
                <p className="text-xs text-slate-400">
                  ወደ ድርጅቱ የኢአርፒ ሲስተም በመለያዎ ይግቡ
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-rose-950/70 border border-rose-700/80 text-rose-200 text-xs font-medium flex items-start gap-2.5"
                >
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={(e) => handleLogin(e)} className="space-y-4">
                <div>
                  <label
                    htmlFor="erp-username"
                    className="block text-xs font-semibold text-slate-200 mb-1.5"
                  >
                    Username <span className="text-slate-400 font-normal">/ የተጠቃሚ ስም</span>
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      id="erp-username"
                      type="text"
                      required
                      autoFocus
                      autoComplete="username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Enter your ERP username"
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="erp-password"
                      className="block text-xs font-semibold text-slate-200"
                    >
                      Password <span className="text-slate-400 font-normal">/ የይለፍ ቃል</span>
                    </label>
                    <div className="flex items-center gap-2">
                      {capsLockOn && (
                        <span className="text-[10px] font-bold text-amber-400 font-mono">
                          CAPS LOCK ON
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowSupportTip((v) => !v)}
                        className="text-[11px] font-medium text-blue-400 hover:text-blue-300 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <HelpCircle className="w-3 h-3" />
                        Reset Access?
                      </button>
                    </div>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      id="erp-password"
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onKeyUp={(e) => setCapsLockOn(e.getModifierState("CapsLock"))}
                      placeholder="Enter your password"
                      className="w-full pl-10 pr-10 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {showSupportTip && (
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-slate-300 leading-relaxed">
                    For password resets or role changes, contact your{" "}
                    <strong className="text-white">System Administrator</strong> or{" "}
                    <strong className="text-white">ICT Support Desk</strong>. All credential events are audited.
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3 px-4 rounded-xl text-xs font-bold uppercase tracking-wider text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 active:scale-[0.99] disabled:opacity-60 transition-all shadow-lg shadow-blue-950/60 flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Signing In...</span>
                    </>
                  ) : (
                    <>
                      <span>Sign In to Workspace</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              {/* Collapsible Role Evaluation Drawer (Hidden by Default for Clean ERP UX) */}
              <div className="pt-4 border-t border-slate-800/90 space-y-3">
                <button
                  type="button"
                  onClick={() => setShowRoleDrawer((v) => !v)}
                  className="w-full flex items-center justify-between text-[11px] font-semibold text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                >
                  <span>Training / Sandbox Role Switcher</span>
                  {showRoleDrawer ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>

                {showRoleDrawer && (
                  <div className="space-y-2.5 pt-1">
                    <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-950 border border-slate-800 text-[10px] font-bold">
                      {(
                        [
                          { id: "ALL", label: "All" },
                          { id: "EXEC", label: "Executive" },
                          { id: "HR_FIN", label: "HR & Finance" },
                          { id: "OPS", label: "Site Ops" },
                        ] as const
                      ).map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setRoleGroup(t.id)}
                          className={`flex-1 py-1 rounded-md cursor-pointer transition-colors ${
                            roleGroup === t.id
                              ? "bg-blue-600 text-white"
                              : "text-slate-400 hover:text-slate-200"
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>

                    <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1">
                      {filteredRoles.map((profile) => (
                        <div
                          key={profile.username}
                          className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-950/90 border border-slate-800 hover:border-slate-700 text-[11px]"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-white truncate">
                              {profile.name}{" "}
                              <span className="font-mono text-blue-400 text-[10px]">
                                @{profile.username}
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-400 truncate">
                              {profile.roleTitle}
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleQuickRoleSelect(profile, false)}
                              className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-[10px] font-semibold text-slate-300 hover:text-white cursor-pointer"
                            >
                              Fill
                            </button>
                            <button
                              type="button"
                              disabled={isSubmitting}
                              onClick={() => handleQuickRoleSelect(profile, true)}
                              className="px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-500 text-[10px] font-bold text-white cursor-pointer disabled:opacity-50"
                            >
                              Enter
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Enterprise Compliance Footer */}
      <footer className="relative z-10 w-full border-t border-slate-800/80 bg-slate-950/70">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-400">
          <span>
            &copy; {new Date().getFullYear()} {companySettings.companyNameEn}. All rights reserved.
          </span>
          <div className="flex items-center gap-3 flex-wrap justify-center">
            <span>ISO 9001:2015</span>
            <span className="text-slate-700">&bull;</span>
            <span>FIDIC &amp; PPA Compliance</span>
            <span className="text-slate-700">&bull;</span>
            <span>IFRS &amp; POEPA 1268/2022</span>
            <span className="text-slate-700">&bull;</span>
            <Link
              href="/verify"
              className="text-blue-400 hover:text-blue-300 hover:underline font-semibold"
            >
              QR Document Verification
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

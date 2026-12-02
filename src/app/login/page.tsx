"use client";

import React, { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { NetworkStatusBadge } from "@/components/common/NetworkStatusBadge";
import {
  ShieldCheck,
  User,
  Lock,
  Eye,
  EyeOff,
  Sparkles,
  ArrowRight,
  HardHat,
  FileCheck2,
  Package,
  DollarSign,
  Briefcase,
  Users,
  Shield,
  Loader2,
  CheckCircle2,
} from "lucide-react";

interface DemoPersona {
  username: string;
  name: string;
  amharicName: string;
  role: string;
  roleAmharic: string;
  department: string;
  icon: React.ReactNode;
  color: string;
  badge: string;
  description: string;
}

const DEMO_PERSONAS: DemoPersona[] = [
  {
    username: "admin",
    name: "System Administrator",
    amharicName: "ሲስተም አስተዳዳሪ",
    role: "System Administrator",
    roleAmharic: "የስርዓቱ ዋና ኃላፊ",
    department: "Executive IT Directorate",
    icon: <Shield className="w-4 h-4 text-rose-500" />,
    color: "border-rose-200 dark:border-rose-900/60 bg-rose-50/50 dark:bg-rose-950/20 hover:border-rose-400",
    badge: "Full Control",
    description: "System kernel, RBAC roles, database telemetry, and global configurations.",
  },
  {
    username: "abebe",
    name: "Abebe Kebede",
    amharicName: "አበበ ከበደ",
    role: "Senior Project Manager",
    roleAmharic: "ዋና የፕሮጀክት ስራ አስኪያጅ",
    department: "Project Operations",
    icon: <HardHat className="w-4 h-4 text-blue-500" />,
    color: "border-blue-200 dark:border-blue-900/60 bg-blue-50/50 dark:bg-blue-950/20 hover:border-blue-400",
    badge: "Site Diary & MRs",
    description: "Civil projects, daily diary (OF-028), site progress S-curves, and material requests.",
  },
  {
    username: "tariku",
    name: "Tariku Tesfaye",
    amharicName: "ታሪኩ ተስፋዬ",
    role: "Site Resident Engineer",
    roleAmharic: "ሳይት ሬዚደንት መሃንዲስ",
    department: "Site QA/QC Engineering",
    icon: <FileCheck2 className="w-4 h-4 text-cyan-500" />,
    color: "border-cyan-200 dark:border-cyan-900/60 bg-cyan-50/50 dark:bg-cyan-950/20 hover:border-cyan-400",
    badge: "QC & Instructions",
    description: "Field instructions (SI-01), lab quality tests (QC-01), and joint measurements (MS-01).",
  },
  {
    username: "tigist",
    name: "Tigist Haile",
    amharicName: "ትዕግስት ኃይሌ",
    role: "Site Storekeeper",
    roleAmharic: "የሳይት እቃ ግምጃ ቤት ኃላፊ",
    department: "Supply Chain & Materials",
    icon: <Package className="w-4 h-4 text-emerald-500" />,
    color: "border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 hover:border-emerald-400",
    badge: "M-19 SIV & Stock",
    description: "Store inventory, bin cards, daily deliveries (OF-033), and store issue vouchers.",
  },
  {
    username: "sara",
    name: "Sara Tadesse",
    amharicName: "ሳራ ታደሰ",
    role: "Senior Project Accountant",
    roleAmharic: "ዋና የፕሮጀክት ሂሳብ ሹም",
    department: "Finance & Accounts Payable",
    icon: <DollarSign className="w-4 h-4 text-green-500" />,
    color: "border-green-200 dark:border-green-900/60 bg-green-50/50 dark:bg-green-950/20 hover:border-green-400",
    badge: "PV-01 & Tax",
    description: "General ledger, payment vouchers (PV-01), withholding tax receipts, and petty cash.",
  },
  {
    username: "ermias",
    name: "Ermias Assefa",
    amharicName: "ኤርሚያስ አሰፋ",
    role: "Commercial Director",
    roleAmharic: "የንግድና ኮንትራት ዳይሬክተር",
    department: "Contracts & Commercial",
    icon: <Briefcase className="w-4 h-4 text-purple-500" />,
    color: "border-purple-200 dark:border-purple-900/60 bg-purple-50/50 dark:bg-purple-950/20 hover:border-purple-400",
    badge: "FIDIC & Subcontracts",
    description: "Interim IPCs (OF-060), subcontracts (SUB-01), variations (VO), and claims (Cl. 20.1).",
  },
  {
    username: "chala",
    name: "Chala Bekele",
    amharicName: "ጫላ በቀለ",
    role: "Finance Director (CFO)",
    roleAmharic: "የፋይናንስና ንብረት ዳይሬክተር",
    department: "Executive Treasury",
    icon: <Users className="w-4 h-4 text-indigo-500" />,
    color: "border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/50 dark:bg-indigo-950/20 hover:border-indigo-400",
    badge: "Executive Sign-Off",
    description: "High-value payment vouchers, IFRS financial statements, and corporate banking.",
  },
  {
    username: "alazar",
    name: "Alazar Mengistu",
    amharicName: "አልአዛር መንግስቱ",
    role: "Chief Internal Auditor",
    roleAmharic: "ዋና የውስጥ ኦዲተር",
    department: "Supervision & Governance",
    icon: <ShieldCheck className="w-4 h-4 text-amber-500" />,
    color: "border-amber-200 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/20 hover:border-amber-400",
    badge: "OFAG Compliance",
    description: "Immutable audit logs, material disposal inspections (MD-01), and compliance audit trails.",
  },
];

const PERSONA_META: Record<
  string,
  { group: "EXEC" | "OPS" | "FIN_AUDIT"; doaBadge: string }
> = {
  admin: { group: "EXEC", doaBadge: "L5 Unlimited" },
  ermias: { group: "EXEC", doaBadge: "L4 • 12M ETB" },
  chala: { group: "FIN_AUDIT", doaBadge: "L5 • 15M ETB" },
  abebe: { group: "OPS", doaBadge: "L3 • 5M ETB" },
  tariku: { group: "OPS", doaBadge: "L2 • 2M ETB" },
  tigist: { group: "OPS", doaBadge: "L2 • 300K ETB" },
  sara: { group: "FIN_AUDIT", doaBadge: "L3 • 1.5M ETB" },
  alazar: { group: "FIN_AUDIT", doaBadge: "Audit Read-Only" },
};

export default function LoginPage() {
  const companySettings = useCompanySettings();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [personaGroup, setPersonaGroup] = useState<"ALL" | "EXEC" | "OPS" | "FIN_AUDIT">("ALL");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedPersona, setSelectedPersona] = useState<string | null>(null);
  const router = useRouter();

  const handleLogin = async (e?: React.FormEvent, customUser?: string, customPass?: string) => {
    if (e) e.preventDefault();
    setError("");
    setIsSubmitting(true);

    const loginUser = (customUser || username).trim();
    const loginPass = customPass || password;

    try {
      const res = await signIn("credentials", {
        username: loginUser,
        password: loginPass,
        redirect: false,
      });

      if (res?.error) {
        setError("Invalid username or password, or account suspended. Please verify your credentials.");
        setIsSubmitting(false);
      } else {
        let target = "/";
        if (typeof window !== "undefined") {
          const cb = new URLSearchParams(window.location.search).get("callbackUrl");
          if (cb && cb.startsWith("/") && !cb.startsWith("//")) {
            target = cb;
          }
        }
        router.push(target);
        router.refresh();
      }
    } catch {
      setError("An unexpected authentication error occurred. Please try again.");
      setIsSubmitting(false);
    }
  };

  const handleSelectPersona = (persona: DemoPersona, mode: "LOGIN" | "FILL" = "LOGIN") => {
    const defaultPass = persona.username === "admin" ? "admin123" : "password123";
    setUsername(persona.username);
    setPassword(defaultPass);
    setSelectedPersona(persona.username);
    setError("");
    if (mode === "LOGIN") {
      handleLogin(undefined, persona.username, defaultPass);
    }
  };

  const visiblePersonas = DEMO_PERSONAS.filter((p) => {
    if (personaGroup === "ALL") return true;
    return PERSONA_META[p.username]?.group === personaGroup;
  });

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between p-4 sm:p-6 lg:p-8 relative overflow-hidden">
      {/* Ambient Architectural Glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-32 w-96 h-96 rounded-full bg-blue-600/15 blur-3xl" />
        <div className="absolute -bottom-40 -right-32 w-[28rem] h-[28rem] rounded-full bg-emerald-600/10 blur-3xl" />
      </div>

      {/* Top Header Bar */}
      <header className="relative z-10 max-w-7xl w-full mx-auto flex items-center justify-between py-2 border-b border-slate-800/70 pb-4">
        <div className="flex items-center gap-3.5">
          <CompanyLogo size={40} className="shadow-lg" showRing />
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm sm:text-base font-black tracking-tight text-white">
                {companySettings.companyNameEn}
              </span>
              <span className="hidden md:inline-block px-2 py-0.5 rounded-md bg-blue-500/15 text-blue-300 border border-blue-500/30 font-mono text-[10px] font-bold">
                ERP v2.6
              </span>
            </div>
            <span className="text-[11px] text-amber-400 font-bold tracking-wider block">
              {companySettings.companyNameAm}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <NetworkStatusBadge />
          <Link
            href="/verify"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-200 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-700 transition-all shadow-xs"
            title="Public Document Verification Portal"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden sm:inline">Verify Document (QR)</span>
          </Link>
        </div>
      </header>

      {/* Center Body Grid */}
      <main className="relative z-10 max-w-7xl w-full mx-auto my-auto py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left Column: Executive Identity Authentication Card */}
        <div className="lg:col-span-5 w-full max-w-md mx-auto flex flex-col justify-center">
          <div className="bg-slate-900/90 backdrop-blur-xl rounded-3xl p-7 sm:p-8 shadow-2xl border border-slate-800 text-white space-y-6">
            <div className="text-center space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[11px] font-bold font-mono">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>{companySettings.grade}</span>
              </div>
              <h1 className="text-2xl font-black tracking-tight text-white">
                Executive Command Access
              </h1>
              <p className="text-xs text-amber-400/90 font-semibold">
                {companySettings.mottoEn}
              </p>
              <p className="text-xs text-slate-400">
                Authenticate with your corporate ERP credentials or choose an RBAC role profile.
              </p>
            </div>

            {error && (
              <div className="p-3.5 rounded-xl bg-rose-950/70 border border-rose-700/80 text-rose-200 text-xs font-medium flex items-start gap-2.5">
                <span className="font-black text-rose-400">✕</span>
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={(e) => handleLogin(e)} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                  Username / የተጠቃሚ ስም
                </label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. admin, abebe, ermias, chala"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-950/80 border border-slate-700 rounded-xl text-xs font-medium text-white placeholder-slate-500 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300">
                    Password / የይለፍ ቃል
                  </label>
                  {capsLockOn && (
                    <span className="text-[10px] font-bold text-amber-400 font-mono">
                      CAPS LOCK ON
                    </span>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyUp={(e) => setCapsLockOn(e.getModifierState("CapsLock"))}
                    placeholder="••••••••••••"
                    className="w-full pl-10 pr-10 py-2.5 bg-slate-950/80 border border-slate-700 rounded-xl text-xs font-medium text-white placeholder-slate-500 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer"
                    title={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 px-4 rounded-xl text-xs font-black uppercase tracking-wider text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 active:scale-[0.99] disabled:opacity-60 transition-all shadow-lg shadow-blue-950/60 flex items-center justify-center gap-2 mt-2 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Authenticating Session...</span>
                  </>
                ) : (
                  <>
                    <span>Enter Command Center</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {/* Security & Governance Metadata Footer */}
            <div className="pt-4 border-t border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span className="font-mono text-slate-400">
                  Demo: <code className="text-slate-200">password123</code> (admin: <code className="text-slate-200">admin123</code>)
                </span>
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>JWT Protected</span>
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-[10px] font-semibold text-center">
                <div className="py-1.5 px-2 rounded-lg bg-slate-950/70 border border-slate-800 text-slate-300">
                  15 Canonical Roles
                </div>
                <div className="py-1.5 px-2 rounded-lg bg-slate-950/70 border border-slate-800 text-slate-300">
                  5-Tier DoA Matrix
                </div>
                <div className="py-1.5 px-2 rounded-lg bg-slate-950/70 border border-slate-800 text-slate-300">
                  Four-Eyes SoD
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Categorized 1-Click RBAC Role Switcher */}
        <div className="lg:col-span-7 flex flex-col justify-center">
          <div className="bg-slate-900/75 backdrop-blur-xl rounded-3xl p-6 sm:p-7 border border-slate-800 shadow-2xl space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-base sm:text-lg font-black text-white tracking-tight">
                    RBAC Role Switcher (የሙከራ ተጠቃሚዎች)
                  </h2>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-blue-300 bg-blue-500/15 px-2 py-0.5 rounded-md border border-blue-500/30">
                    1-Click Persona Access
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Launch directly into an executive, engineering, treasury, or audit workspace with enforced DoA ceilings.
                </p>
              </div>

              {/* Category Tabs */}
              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-950/90 border border-slate-800 text-[11px] font-bold shrink-0">
                {(
                  [
                    { id: "ALL", label: `All (${DEMO_PERSONAS.length})` },
                    { id: "EXEC", label: "Executive" },
                    { id: "OPS", label: "Site & Supply" },
                    { id: "FIN_AUDIT", label: "Finance & Audit" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setPersonaGroup(tab.id)}
                    className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                      personaGroup === tab.id
                        ? "bg-blue-600 text-white"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {visiblePersonas.map((p) => {
                const isSelected = selectedPersona === p.username;
                const meta = PERSONA_META[p.username];
                return (
                  <div
                    key={p.username}
                    className={`rounded-2xl border bg-slate-950/80 border-slate-800 hover:border-blue-500/60 hover:bg-slate-900/90 transition-all p-3.5 flex flex-col justify-between ${
                      isSelected ? "ring-2 ring-blue-500 border-blue-500" : ""
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="p-2 rounded-xl bg-slate-900 border border-slate-700/80 shrink-0">
                            {p.icon}
                          </div>
                          <div>
                            <span className="font-bold text-xs text-white block">
                              {p.name}
                            </span>
                            <span className="text-[10px] font-medium text-slate-400 block">
                              {p.amharicName} &bull;{" "}
                              <code className="font-mono font-bold text-blue-400">
                                @{p.username}
                              </code>
                            </span>
                          </div>
                        </div>
                        <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-800 text-slate-200 border border-slate-700 shrink-0">
                          {p.badge}
                        </span>
                      </div>

                      <p className="text-[11px] text-slate-300 mt-2.5 leading-snug line-clamp-2">
                        {p.description}
                      </p>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-slate-800/90 flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono font-semibold text-emerald-400">
                        {meta?.doaBadge || p.department}
                      </span>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleSelectPersona(p, "FILL")}
                          className="px-2 py-1 rounded-lg text-[10px] font-semibold text-slate-300 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-700 transition cursor-pointer"
                          title="Populate login form without auto-submitting"
                        >
                          Fill
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSelectPersona(p, "LOGIN")}
                          disabled={isSubmitting}
                          className="px-2.5 py-1 rounded-lg text-[10px] font-bold text-white bg-blue-600 hover:bg-blue-500 transition flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          <span>Sign In</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 max-w-7xl w-full mx-auto py-3 border-t border-slate-800/70 text-center text-xs text-slate-400 flex flex-col sm:flex-row items-center justify-between gap-2">
        <span>
          &copy; 2026 {companySettings.companyNameEn}. All rights reserved.
        </span>
        <div className="flex items-center gap-3 flex-wrap justify-center text-[11px]">
          <span>EBCS &amp; ISO 9001:2015</span>
          <span className="text-slate-600">&bull;</span>
          <span>FIDIC Conditions</span>
          <span className="text-slate-600">&bull;</span>
          <span>IFRS IAS 16 &amp; POEPA 18%</span>
          <span className="text-slate-600">&bull;</span>
          <Link href="/verify" className="text-blue-400 hover:text-blue-300 hover:underline font-semibold">
            Public Document Verification
          </Link>
        </div>
      </footer>
    </div>
  );
}

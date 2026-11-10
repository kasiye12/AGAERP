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

export default function LoginPage() {
  const companySettings = useCompanySettings();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedPersona, setSelectedPersona] = useState<string | null>(null);
  const router = useRouter();

  const handleLogin = async (e?: React.FormEvent, customUser?: string, customPass?: string) => {
    if (e) e.preventDefault();
    setError("");
    setIsSubmitting(true);

    const loginUser = customUser || username;
    const loginPass = customPass || password;

    try {
      const res = await signIn("credentials", {
        username: loginUser,
        password: loginPass,
        redirect: false,
      });

      if (res?.error) {
        setError("Invalid username or password. Please verify credentials.");
        setIsSubmitting(false);
      } else {
        router.push("/");
        router.refresh();
      }
    } catch {
      setError("An unexpected authentication error occurred. Please try again.");
      setIsSubmitting(false);
    }
  };

  const handleSelectPersona = (persona: DemoPersona) => {
    const defaultPass = persona.username === "admin" ? "admin123" : "password123";
    setUsername(persona.username);
    setPassword(defaultPass);
    setSelectedPersona(persona.username);
    // Instant login on click for seamless testing
    handleLogin(undefined, persona.username, defaultPass);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-950 to-blue-950 text-slate-100 flex flex-col justify-between p-4 sm:p-6 lg:p-8">
      {/* Top Header Bar */}
      <header className="max-w-7xl w-full mx-auto flex items-center justify-between py-2">
        <div className="flex items-center gap-3">
          <CompanyLogo size={36} className="shadow-lg" showRing />
          <div>
            <span className="text-sm font-black tracking-tight text-white block">
              {companySettings.companyNameEn}
            </span>
            <span className="text-[10px] text-amber-400 font-bold tracking-wider block">
              {companySettings.companyNameAm}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <NetworkStatusBadge />
          <Link
            href="/verify"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-300 hover:text-white bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700/80 transition-all shadow-xs"
            title="Public Document Verification Portal"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
            <span className="hidden sm:inline">Verify Document (QR)</span>
          </Link>
        </div>
      </header>

      {/* Center Body Grid */}
      <main className="max-w-7xl w-full mx-auto my-auto py-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Column: Authentic Login Form */}
        <div className="lg:col-span-5 w-full max-w-md mx-auto">
          <div className="bg-white/95 dark:bg-slate-900/90 backdrop-blur-md rounded-3xl p-7 sm:p-8 shadow-2xl border border-slate-200/80 dark:border-slate-800 text-slate-900 dark:text-white">
            <div className="text-center mb-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/80 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-900 text-xs font-bold font-mono mb-3">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{companySettings.grade}</span>
              </div>
              <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
                Sign in to {companySettings.companyNameEn}
              </h2>
              <p className="text-xs text-amber-600 dark:text-amber-400 font-semibold mt-1">
                {companySettings.mottoEn}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Enter your authorized credentials or select a role persona to test.
              </p>
            </div>

            {error && (
              <div className="mb-5 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-300 text-xs font-medium flex items-center gap-2">
                <span>✕</span>
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={(e) => handleLogin(e)} className="space-y-4.5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                  Username / የተጠቃሚ ስም
                </label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. admin, abebe, tariku, tigist"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                  Password / የይለፍ ቃል
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full pl-10 pr-10 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    title={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 px-4 rounded-xl text-xs font-black uppercase tracking-wider text-white bg-blue-600 hover:bg-blue-700 active:scale-[0.99] disabled:opacity-60 transition-all shadow-md flex items-center justify-center gap-2 mt-2"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Signing In...</span>
                  </>
                ) : (
                  <>
                    <span>Enter Command Center</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
              <span className="font-mono">Default Pass: password123</span>
              <span className="text-emerald-500 font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>SSL Encrypted</span>
              </span>
            </div>
          </div>
        </div>

        {/* Right Column: 1-Click Role Switcher & Persona Catalog */}
        <div className="lg:col-span-7">
          <div className="bg-slate-900/60 backdrop-blur-md rounded-3xl p-6 sm:p-7 border border-slate-800/80 shadow-2xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-black text-white tracking-tight">
                    1-Click Role Personas (የሙከራ ተጠቃሚዎች)
                  </h3>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-blue-400 bg-blue-950 px-2 py-0.5 rounded-md border border-blue-900">
                    Fast RBAC Switcher
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Click any role card below to instantly populate credentials and experience that user&apos;s tailored dashboard and permissions.
                </p>
              </div>
              <span className="text-[11px] font-mono text-slate-400 bg-slate-800 px-2.5 py-1 rounded-lg self-start sm:self-auto shrink-0">
                8 Key Profiles
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {DEMO_PERSONAS.map((p) => {
                const isSelected = selectedPersona === p.username;
                return (
                  <button
                    key={p.username}
                    type="button"
                    onClick={() => handleSelectPersona(p)}
                    className={`text-left p-3.5 rounded-2xl border transition-all relative overflow-hidden group ${p.color} ${
                      isSelected ? "ring-2 ring-blue-500" : ""
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="p-2 rounded-xl bg-white dark:bg-slate-900 shadow-2xs border border-slate-200 dark:border-slate-800">
                          {p.icon}
                        </div>
                        <div>
                          <span className="font-bold text-xs text-slate-900 dark:text-white block">
                            {p.name}
                          </span>
                          <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 block">
                            {p.amharicName} • <code className="font-mono font-bold text-blue-600 dark:text-blue-400">{p.username}</code>
                          </span>
                        </div>
                      </div>
                      <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 shrink-0">
                        {p.badge}
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-2.5 leading-snug font-medium line-clamp-2">
                      {p.description}
                    </p>

                    <div className="mt-2.5 pt-2 border-t border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between text-[10px] font-bold text-blue-600 dark:text-blue-400">
                      <span>Sign in as {p.role.split(" ")[0]}</span>
                      <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-7xl w-full mx-auto py-2 text-center text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2">
        <span>
          © 2026 {companySettings.companyNameEn}. All rights reserved.
        </span>
        <div className="flex items-center gap-4 text-[11px]">
          <span>EBCS &amp; ISO 9001:2015</span>
          <span>•</span>
          <span>IFRS IAS 16 &amp; POEPA 18%</span>
          <span>•</span>
          <Link href="/verify" className="text-blue-400 hover:underline">
            Public Document Verification
          </Link>
        </div>
      </footer>
    </div>
  );
}

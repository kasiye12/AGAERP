"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Users,
  Shield,
  GitMerge,
  Inbox,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";

export function AdminGovernanceNav() {
  const pathname = usePathname();

  const navItems = [
    {
      id: "users",
      step: "01",
      name: "Users & Identities",
      amharic: "የተጠቃሚዎች መለያ",
      href: "/settings/users",
      icon: Users,
      accent: "blue",
      scopeTag: "Admin",
      description: "Staff credentials, project scopes & role assignment",
      active: pathname.startsWith("/settings/users"),
    },
    {
      id: "roles",
      step: "02",
      name: "Roles, DoA & RBAC",
      amharic: "ሚናዎችና ፈቃዶች",
      href: "/settings/roles",
      icon: Shield,
      accent: "emerald",
      scopeTag: "Admin",
      description: "5-Tier DoA ceilings, permissions matrix & SoD audit",
      active: pathname.startsWith("/settings/roles"),
    },
    {
      id: "workflows",
      step: "03",
      name: "Workflow Engine",
      amharic: "የፍቃድ ሂደት",
      href: "/settings/workflows",
      icon: GitMerge,
      accent: "purple",
      scopeTag: "Admin",
      description: "Sequential/parallel chains, conditions & version pins",
      active: pathname.startsWith("/settings/workflows"),
    },
    {
      id: "approvals",
      step: "04",
      name: "Approvals Command",
      amharic: "የውሳኔ ሳጥን",
      href: "/approvals",
      icon: Inbox,
      accent: "amber",
      scopeTag: "Inbox",
      description: "Cross-module executive authorization & sign-off",
      active: pathname === "/approvals",
    },
  ];

  return (
    <div className="mb-6 space-y-3">
      {/* Executive Governance Core Architecture Strip */}
      <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 text-white px-4 py-3 rounded-2xl border border-slate-800/90 shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-600/20 text-blue-300 border border-blue-500/30 font-black text-[10px] uppercase tracking-wider">
            <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
            Governance &amp; Authorization Core
          </span>
          <span className="font-medium text-slate-300">
            Unified Identity &bull; 5-Tier Delegation of Authority (DoA) &bull; Four-Eyes SoD
          </span>
        </div>

        {/* 4-Stage Flow Pill Strip */}
        <div className="hidden lg:flex items-center gap-2 text-[11px] font-mono text-slate-400">
          <span className="px-2 py-0.5 rounded bg-slate-800/80 text-blue-300 font-bold border border-slate-700/80">
            1. Identities
          </span>
          <ArrowRight className="w-3 h-3 text-slate-600" />
          <span className="px-2 py-0.5 rounded bg-slate-800/80 text-emerald-300 font-bold border border-slate-700/80">
            2. RBAC &amp; DoA
          </span>
          <ArrowRight className="w-3 h-3 text-slate-600" />
          <span className="px-2 py-0.5 rounded bg-slate-800/80 text-purple-300 font-bold border border-slate-700/80">
            3. Workflows
          </span>
          <ArrowRight className="w-3 h-3 text-slate-600" />
          <span className="px-2 py-0.5 rounded bg-slate-800/80 text-amber-300 font-bold border border-slate-700/80">
            4. Sign-Offs
          </span>
        </div>
      </div>

      {/* 4 Connected Navigation Pillar Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {navItems.map((item) => {
          const Icon = item.icon;
          const activeClasses =
            item.accent === "blue"
              ? "bg-blue-50/90 dark:bg-blue-950/40 border-blue-600 dark:border-blue-500 ring-1 ring-blue-600/25"
              : item.accent === "emerald"
              ? "bg-emerald-50/90 dark:bg-emerald-950/40 border-emerald-600 dark:border-emerald-500 ring-1 ring-emerald-600/25"
              : item.accent === "purple"
              ? "bg-indigo-50/90 dark:bg-indigo-950/40 border-indigo-600 dark:border-indigo-500 ring-1 ring-indigo-600/25"
              : "bg-amber-50/90 dark:bg-amber-950/40 border-amber-600 dark:border-amber-500 ring-1 ring-amber-600/25";

          const iconActiveClasses =
            item.accent === "blue"
              ? "bg-blue-600 text-white"
              : item.accent === "emerald"
              ? "bg-emerald-600 text-white"
              : item.accent === "purple"
              ? "bg-indigo-600 text-white"
              : "bg-amber-600 text-white";

          return (
            <Link
              key={item.id}
              href={item.href}
              className={`group p-3.5 rounded-xl border transition-all text-left flex flex-col justify-between shadow-2xs ${
                item.active
                  ? activeClasses
                  : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50/70 dark:hover:bg-slate-800/50"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div
                    className={`p-2 rounded-lg transition-colors ${
                      item.active
                        ? iconActiveClasses
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 group-hover:bg-slate-200 dark:group-hover:bg-slate-700"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="font-mono text-[10px] font-bold text-slate-400">
                    {item.step}
                  </span>
                </div>

                {item.active ? (
                  <span className="flex items-center gap-1 text-[10px] font-black uppercase text-slate-800 dark:text-slate-100 tracking-wider bg-white/80 dark:bg-slate-900/80 px-2 py-0.5 rounded-full border border-slate-200/80 dark:border-slate-700">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Active
                  </span>
                ) : (
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                    {item.scopeTag}
                  </span>
                )}
              </div>

              <div className="mt-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-slate-900 dark:text-white">
                    {item.name}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-400">
                    {item.amharic}
                  </span>
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 font-medium line-clamp-1 mt-0.5">
                  {item.description}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

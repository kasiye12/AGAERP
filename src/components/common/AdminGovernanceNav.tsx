"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Users, Shield, GitMerge, ExternalLink, ArrowRight, CheckCircle2 } from "lucide-react";

export function AdminGovernanceNav() {
  const pathname = usePathname();

  const navItems = [
    {
      id: "users",
      name: "1. Users & Accounts",
      amharic: "የተጠቃሚዎች መለያ",
      href: "/settings/users",
      icon: Users,
      description: "Staff credentials & primary role assignment",
      active: pathname.startsWith("/settings/users"),
    },
    {
      id: "roles",
      name: "2. Roles & Permissions (RBAC)",
      amharic: "ሚናዎችና ፈቃዶች",
      href: "/settings/roles",
      icon: Shield,
      description: "5-Tier DoA limits & permission matrix",
      active: pathname.startsWith("/settings/roles"),
    },
    {
      id: "workflows",
      name: "3. Workflow Management",
      amharic: "የፍቃድ ሂደት መቆጣጠሪያ",
      href: "/settings/workflows",
      icon: GitMerge,
      description: "Sequential/parallel multi-level approval chains",
      active: pathname.startsWith("/settings/workflows"),
    },
    {
      id: "approvals",
      name: "4. Approvals Inbox",
      amharic: "የውሳኔ ሳጥን",
      href: "/approvals",
      icon: ExternalLink,
      description: "Universal cross-department document queue",
      active: pathname === "/approvals",
    },
  ];

  return (
    <div className="mb-6 space-y-3">
      {/* Enterprise Governance Architecture Flow Banner */}
      <div className="bg-slate-900 text-white p-3.5 rounded-2xl border border-slate-800 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="px-2 py-0.5 rounded-md bg-blue-600 text-white font-black text-[10px] uppercase tracking-wider">
            Enterprise Governance Core
          </span>
          <span className="font-semibold text-slate-200">
            Unified System Administration &bull; Roles &bull; Permissions &bull; Workflow Engine
          </span>
        </div>

        {/* 3-Step Flow Indicator */}
        <div className="hidden lg:flex items-center gap-2 text-[11px] font-mono text-slate-400">
          <span className="text-blue-400 font-bold">Users</span>
          <ArrowRight className="w-3 h-3 text-slate-600" />
          <span className="text-emerald-400 font-bold">Roles &amp; Authority</span>
          <ArrowRight className="w-3 h-3 text-slate-600" />
          <span className="text-purple-400 font-bold">Approval Workflows</span>
          <ArrowRight className="w-3 h-3 text-slate-600" />
          <span className="text-amber-400 font-bold">All ERP Modules</span>
        </div>
      </div>

      {/* 4 Connected Governance Navigation Tabs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.id}
              href={item.href}
              className={`p-3 rounded-xl border transition-all text-left flex flex-col justify-between ${
                item.active
                  ? "bg-blue-50/90 dark:bg-blue-950/40 border-blue-600 dark:border-blue-500 shadow-xs ring-1 ring-blue-600/30"
                  : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50"
              }`}
            >
              <div className="flex items-center justify-between">
                <div
                  className={`p-2 rounded-lg ${
                    item.active
                      ? "bg-blue-600 text-white"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                {item.active && (
                  <span className="flex items-center gap-1 text-[10px] font-black uppercase text-blue-600 dark:text-blue-400 tracking-wider">
                    <CheckCircle2 className="w-3 h-3" /> Active View
                  </span>
                )}
              </div>

              <div className="mt-2.5">
                <div
                  className={`text-xs font-black ${
                    item.active
                      ? "text-blue-900 dark:text-blue-200"
                      : "text-slate-800 dark:text-slate-200"
                  }`}
                >
                  {item.name}
                </div>
                <div className="text-[10px] text-slate-400 font-medium line-clamp-1 mt-0.5">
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

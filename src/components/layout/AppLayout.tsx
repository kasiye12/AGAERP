"use client";

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';
import { filterNavigationGroups, getUserPermittedModules } from '@/lib/rbac';
import {
  LayoutDashboard,
  Briefcase,
  Package,
  FileText,
  Users,
  Settings,
  Menu,
  X,
  Globe,
  Truck,
  Wrench,
  ShoppingCart, 
  ShieldAlert, 
  Building, 
  LineChart, 
  Shield, 
  Code2, 
  HelpCircle,
  ChevronDown,
  ChevronRight,
  Wallet,
  ClipboardCheck,
  Building2,
  HardHat,
  Bell,
  Scale,
  Layers,
  DollarSign,
  Gavel,
  Award,
  Clock,
  Calendar,
  Receipt,
  ArrowRightLeft,
  ShieldCheck,
  Fuel,
  UserCheck,
  Sparkles,
  TrendingUp,
  CheckCircle2,
  Landmark,
  Calculator,
} from 'lucide-react';
import { CompanyLogo } from '@/components/common/CompanyLogo';

const navigationGroups = [
  {
    title: 'Overview & Command',
    icon: LayoutDashboard,
    items: [
      { name: 'Dashboard', href: '/', icon: LayoutDashboard },
      { name: 'Executive Approvals', href: '/approvals', icon: ClipboardCheck },
      { name: 'Alerts & Monitoring', href: '/notifications', icon: Bell },
      { name: 'Business Intelligence', href: '/analytics', icon: LineChart },
      { name: 'Enterprise Reports', href: '/reports', icon: FileText },
      { name: 'Help & User Guide', href: '/help', icon: HelpCircle },
    ]
  },
  {
    title: 'Projects & Contracts',
    icon: Briefcase,
    items: [
      { name: 'Project Admin', href: '/projects', icon: HardHat },
      { name: 'Site Daily Diary (OF-028)', href: '/projects/diary', icon: ClipboardCheck },
      { name: 'Site Quality & Lab Tests (QC-01)', href: '/projects/quality', icon: CheckCircle2 },
      { name: 'Joint Measurements (MS-01)', href: '/projects/measurements', icon: Calculator },
      { name: 'Bids & Tendering', href: '/contracts/bids', icon: Briefcase },
      { name: 'Contract Admin', href: '/contracts', icon: FileText },
      { name: 'Bank Guarantees & Bonds (BG-01)', href: '/contracts/guarantees', icon: Landmark },
      { name: 'Claims & EOT (FIDIC 20.1)', href: '/contracts/claims', icon: Gavel },
      { name: 'Disputes & DAB (DAB-01)', href: '/contracts/disputes', icon: Scale },
      { name: 'Interim Certificates (OF-060)', href: '/contracts/certificates', icon: Award },
      { name: 'Subcontractor Retention (FIDIC)', href: '/contracts/retention', icon: ShieldCheck },
      { name: 'Advance Recovery & APG (14.2)', href: '/contracts/advance', icon: DollarSign },
      { name: 'Contra-Charges & Debits (OF-056)', href: '/contracts/contra-charges', icon: Scale },
      { name: 'Milestone Delays & LD (OF-058)', href: '/contracts/penalties', icon: Clock },
      { name: 'Variation Orders (OF-059)', href: '/contracts/variations', icon: TrendingUp },
      { name: 'Price Escalation & PA (PA-01)', href: '/contracts/escalation', icon: TrendingUp },
      { name: 'Taking-Over & Handover (TOC-01)', href: '/contracts/taking-over', icon: Award },
      { name: 'Performance Cert & Handover (FPC-01)', href: '/contracts/performance-certificate', icon: Award },
      { name: 'Final Payment & Statements (FPC-02)', href: '/contracts/final-payment', icon: CheckCircle2 },
      { name: 'Final Accounts & FPC (OF-061)', href: '/contracts/final-account', icon: Receipt },
      { name: 'Document Vault', href: '/documents', icon: FileText },
      { name: 'Digital Pads Studio (Vouchers)', href: '/documents/pads', icon: Receipt },
      { name: 'Document Security & Verification', href: '/verify', icon: ShieldCheck },
    ]
  },
  {
    title: 'Equipment & Fleet',
    icon: Truck,
    items: [
      { name: 'Heavy Equipment Master', href: '/equipment', icon: Wrench },
      { name: 'Time Tracking & Deployment', href: '/equipment/deployment', icon: Layers },
      { name: 'Rental Agreements & EPCs', href: '/equipment/rentals', icon: FileText },
      { name: 'Fuel & Bowsers Logistics', href: '/equipment/fuel', icon: Fuel },
      { name: 'Maintenance & Job Cards', href: '/equipment/maintenance', icon: Wrench },
      { name: 'Fleet Dispatch & Waybills', href: '/fleet/dispatch', icon: Truck },
      { name: 'Fleet Overview', href: '/fleet', icon: Truck },
    ]
  },
  {
    title: 'Materials & Supply Chain',
    icon: ShoppingCart,
    items: [
      { name: 'Material Requisitions (MR/SR)', href: '/materials/requests', icon: Package },
      { name: 'Purchase Requisitions (PR)', href: '/procurement/requisitions', icon: ClipboardCheck },
      { name: 'Quotations & Bids (RFQ)', href: '/procurement/quotations', icon: Scale },
      { name: 'Purchase Orders (PO)', href: '/procurement/orders', icon: ShoppingCart },
      { name: 'Central Inventory & GRN (M-19)', href: '/materials/inventory', icon: Package },
      { name: 'Daily Deliveries (OF-033)', href: '/materials/deliveries', icon: Truck },
      { name: 'Approved Vendors', href: '/procurement/vendors', icon: Building2 },
      { name: 'Material Master Catalog', href: '/materials', icon: Layers },
      { name: 'Import/Export & LC', href: '/import-export', icon: Globe },
    ]
  },
  {
    title: 'Finance & Accounting',
    icon: Scale,
    items: [
      { name: 'Accounts Receivable (CR-01)', href: '/finance/receivables', icon: TrendingUp },
      { name: 'Accounts Payable (PV-01)', href: '/finance/payables', icon: Receipt },
      { name: 'Bank Reconciliation (BR-01)', href: '/finance/reconciliation', icon: Landmark },
      { name: 'Site Imprest & Petty Cash', href: '/finance/petty-cash', icon: DollarSign },
      { name: 'Budget Control & Ceilings', href: '/finance/budget', icon: DollarSign },
      { name: 'Financial Statements (P&L/BS)', href: '/finance/statements', icon: Scale },
      { name: 'General Ledger & Trial Balance', href: '/finance/ledger', icon: Wallet },
      { name: 'Treasury & Accounts', href: '/finance', icon: FileText },
    ]
  },
  {
    title: 'Human Resources',
    icon: Users,
    items: [
      { name: 'Workforce Operations', href: '/hr', icon: Users },
      { name: 'Personnel Actions & Mobility', href: '/hr/actions', icon: ArrowRightLeft },
      { name: 'Employee Directory', href: '/hr/directory', icon: Users },
      { name: 'Timesheet & Overtime', href: '/hr/timesheet', icon: Clock },
      { name: 'Payroll Processing', href: '/hr/payroll', icon: Wallet },
      { name: 'Leave Management', href: '/hr/leave', icon: Users },
      { name: 'Leave Roster (AL-01)', href: '/hr/leave/roster', icon: Calendar },
      { name: 'Disciplinary & Conduct', href: '/hr/discipline', icon: Gavel },
      { name: 'Clearance & Exit (TC-01)', href: '/hr/clearance', icon: Award },
      { name: 'Recruitment & Onboarding', href: '/hr/recruitment', icon: Users },
      { name: 'HR Cards & Master Data', href: '/hr/master-data', icon: Layers },
      { name: 'Official Letters (Amharic)', href: '/hr/letters', icon: FileText },
    ]
  },
  {
    title: 'General Services & Facilities',
    icon: Building2,
    items: [
      { name: 'General Services Hub', href: '/general-service', icon: Building2 },
      { name: 'Fixed Assets Register', href: '/fixed-assets', icon: Building },
      { name: 'Facilities & Utilities', href: '/general-service/facilities', icon: Building },
      { name: 'Health Claims (OSH)', href: '/general-service/health', icon: ShieldAlert },
      { name: 'OSH Incidents (SAF-01)', href: '/hse/incidents', icon: ShieldAlert },
      { name: 'Toolbox Talks & Audits (OF-071)', href: '/hse/toolbox', icon: HardHat },
    ]
  },
  {
    title: 'Admin & Security',
    icon: Shield,
    items: [
      { name: 'User Management (ERP Style)', href: '/settings/users', icon: UserCheck },
      { name: 'Roles & Permissions', href: '/settings/roles', icon: Shield },
      { name: 'Tax & Withholding Rates', href: '/settings/taxes', icon: Scale },
      { name: 'Audit & Supervision', href: '/audit', icon: ShieldAlert },
      { name: 'System Settings', href: '/settings', icon: Settings },
      { name: 'Audit Logs', href: '/settings/audit-logs', icon: FileText },
      { name: 'Developer API', href: '/developers/api', icon: Code2 },
    ]
  }
];

function NavGroup({ group, pathname }: { group: any, pathname: string }) {
  const isActiveGroup = group.items.some((item: any) => pathname === item.href || pathname.startsWith(`${item.href}/`));
  const isSpecialDashboardMatch = (group.title === 'Overview' || group.title === 'Overview & Command') && pathname === '/';
  
  const [isOpen, setIsOpen] = useState(isActiveGroup || isSpecialDashboardMatch);

  useEffect(() => {
    if (isActiveGroup || isSpecialDashboardMatch) {
      setIsOpen(true);
    }
  }, [pathname, isActiveGroup, isSpecialDashboardMatch]);

  return (
    <div className="mb-2">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full flex items-center justify-between px-3 py-2 text-xs font-bold uppercase tracking-wider rounded-xl transition-all ${
          isActiveGroup || isSpecialDashboardMatch
            ? 'text-white bg-slate-800/40'
            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <group.icon className="w-4 h-4 text-indigo-400 opacity-80" />
          <span>{group.title}</span>
        </div>
        {isOpen ? (
          <ChevronDown className="w-3.5 h-3.5 opacity-60" />
        ) : (
          <ChevronRight className="w-3.5 h-3.5 opacity-60" />
        )}
      </button>
      
      {isOpen && (
        <div className="mt-1 ml-3 space-y-0.5 border-l-2 border-slate-800/80 pl-2">
          {group.items.map((item: any) => {
            const isActive = item.href === '/' ? pathname === '/' : pathname === item.href || pathname.startsWith(`${item.href}/`);
            
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center px-3 py-2 text-xs font-medium rounded-xl transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-600/30 border-l-2 border-cyan-400 font-semibold pl-2.5'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
                }`}
              >
                <item.icon className={`w-3.5 h-3.5 mr-2.5 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span className="truncate">{item.name}</span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

import { GlobalSearch } from './GlobalSearch';
import { ThemeToggle } from '../providers/ThemeToggle';
import { NotificationsBell } from './NotificationsBell';
import { EthiopianDateTimeWidget } from '../common/EthiopianDateTimeWidget';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();
  const { data: session } = useSession();

  const userPermittedModules = useMemo(
    () => getUserPermittedModules(session?.user),
    [session?.user]
  );

  const filteredGroups = useMemo(
    () => filterNavigationGroups(navigationGroups, session?.user),
    [session?.user]
  );

  // Do not render shell for login page
  if (pathname === '/login') {
    return <>{children}</>;
  }

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-[#080d1a] transition-colors relative overflow-hidden">
      {/* Subtle Ambient Decorative Glowing Mesh */}
      <div className="absolute top-0 right-1/4 -z-10 w-[500px] h-[500px] bg-indigo-500/5 dark:bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 left-1/3 -z-10 w-[400px] h-[400px] bg-cyan-500/5 dark:bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Mobile Sidebar overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-slate-950/80 backdrop-blur-xs md:hidden transition-opacity"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Modern High-End Sidebar */}
      <div
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-gradient-to-b from-[#060a14] via-[#0c1322] to-[#060913] text-white shadow-2xl border-r border-slate-800/80 transform transition-transform duration-300 ease-in-out md:static md:translate-x-0 flex flex-col ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Banner */}
        <div className="flex items-center justify-between h-18 px-4 bg-slate-950/80 border-b border-slate-800/80">
          <Link href="/" className="flex items-center gap-3">
            <div className="relative">
              <CompanyLogo size={38} className="shadow-lg" showRing />
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-cyan-400 ring-2 ring-slate-950 animate-pulse" />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-black tracking-tight text-white">
                  TNT ERP
                </span>
                <span className="text-[9px] font-black tracking-wider uppercase px-1.5 py-0.2 rounded bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950">
                  v2.5
                </span>
              </div>
              <span className="text-[9px] font-bold text-slate-400 tracking-wider uppercase truncate max-w-[145px]">
                ★ Construction &amp; Infrastructure ★
              </span>
            </div>
          </Link>
          <button onClick={() => setSidebarOpen(false)} className="md:hidden p-1 text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Group Items */}
        <div className="flex-1 px-3 py-4 space-y-1 overflow-y-auto custom-scrollbar">
          {filteredGroups.map((group) => (
            <NavGroup key={group.title} group={group} pathname={pathname} />
          ))}
          {filteredGroups.length === 0 && (
            <div className="p-4 text-center text-xs text-slate-500 italic">
              Loading authorized modules...
            </div>
          )}
        </div>

        {/* Sidebar Footer User Profile Snippet */}
        {session?.user && (
          <div className="p-3 m-2 rounded-2xl bg-slate-900/90 border border-slate-800/80">
            <Link
              href={
                (session.user as any).roleCode === "ROLE_SYS_ADMIN" ||
                (session.user as any).role?.toLowerCase().includes("administrator")
                  ? "/settings/users"
                  : "/"
              }
              className="flex items-center gap-2.5 group transition-colors"
            >
              <div className="relative">
                <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white font-bold text-xs shadow-sm">
                  {session.user.name?.charAt(0) || 'U'}
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-slate-900" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-white truncate group-hover:text-cyan-400 transition-colors">
                  {session.user.name}
                </p>
                <div className="flex items-center gap-1">
                  <span className="text-[10px] text-indigo-400 font-semibold truncate">
                    {(session.user as any).role || 'Staff'}
                  </span>
                  <span className="text-[9px] text-emerald-400 font-mono">• Online</span>
                </div>
                {/* Role-Based Clearance Tag */}
                <div className="mt-1 flex items-center gap-1 text-[9px] text-slate-400 font-mono">
                  <span className="px-1.5 py-0.2 rounded bg-slate-800 text-slate-300 font-bold border border-slate-700/60">
                    {(session.user as any).roleCode === "ROLE_SYS_ADMIN" ||
                    (session.user as any).role?.toLowerCase().includes("administrator")
                      ? "FULL ACCESS"
                      : `${userPermittedModules.length} MODULES`}
                  </span>
                  <span className="truncate text-slate-500">
                    {(session.user as any).roleCode === "ROLE_SYS_ADMIN"
                      ? "Admin"
                      : "RBAC Active"}
                  </span>
                </div>
              </div>
            </Link>
          </div>
        )}
      </div>

      {/* Main Content Area */}
      <div className="flex flex-col flex-1 w-0 overflow-hidden">
        {/* Top Header with Glassmorphism */}
        <div className="glass-header flex items-center justify-between h-16 px-4 sm:px-6 z-20 transition-colors">
          <button
            onClick={() => setSidebarOpen(true)}
            className="text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 p-2 rounded-xl md:hidden focus:outline-hidden transition-colors mr-3"
          >
            <Menu className="w-5 h-5" />
          </button>
          
          <div className="flex-1 flex justify-between items-center gap-4">
            <div className="flex-1 flex items-center max-w-xl">
              <GlobalSearch />
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <EthiopianDateTimeWidget />

              {session?.user && (
                <div className="flex items-center space-x-2 sm:space-x-3">
                  <Link
                    href="/settings/users"
                    className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors border border-transparent hover:border-slate-200 dark:hover:border-slate-700"
                    title="User Management & Account Profile"
                  >
                    <div className="flex flex-col text-right hidden sm:flex">
                      <span className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
                        {session.user.name} 
                      </span>
                      <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold leading-tight">
                        {(session.user as any).role}
                      </span>
                    </div>
                    <div className="h-8 w-8 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white text-xs font-bold shadow-xs">
                      {session.user.name?.charAt(0) || 'U'}
                    </div>
                  </Link>

                  <div className="h-5 w-px bg-slate-200 dark:bg-slate-800" />
                  <NotificationsBell />
                  <ThemeToggle />
                  <div className="h-5 w-px bg-slate-200 dark:bg-slate-800" />

                  <button 
                    onClick={() => signOut()}
                    className="text-xs font-bold text-rose-600 dark:text-rose-400 hover:text-white hover:bg-rose-600 px-3 py-1.5 rounded-xl transition-all"
                  >
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Page Main View */}
        <main className="flex-1 relative overflow-y-auto focus:outline-hidden bg-slate-50 dark:bg-[#080d1a] transition-colors">
          <div className="py-6 px-4 sm:px-6 md:px-8 max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

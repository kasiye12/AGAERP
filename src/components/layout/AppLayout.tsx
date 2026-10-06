"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';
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
    ]
  },
  {
    title: 'Projects & Contracts',
    icon: Briefcase,
    items: [
      { name: 'Project Admin', href: '/projects', icon: HardHat },
      { name: 'Site Daily Diary (OF-028)', href: '/projects/diary', icon: ClipboardCheck },
      { name: 'Bids & Tendering', href: '/contracts/bids', icon: Briefcase },
      { name: 'Contract Admin', href: '/contracts', icon: FileText },
      { name: 'Retention & Guarantees (FIDIC)', href: '/contracts/retention', icon: ShieldCheck },
      { name: 'Advance Recovery & APG (14.2)', href: '/contracts/advance', icon: DollarSign },
      { name: 'Contra-Charges & Debits (OF-056)', href: '/contracts/contra-charges', icon: Scale },
      { name: 'Document Vault', href: '/documents', icon: FileText },
      { name: 'Digital Pads Studio (Vouchers)', href: '/documents/pads', icon: Receipt },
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
      { name: 'Accounts Payable (PV-01)', href: '/finance/payables', icon: Receipt },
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
      { name: 'Tax & Withholding Rates', href: '/settings/taxes', icon: Scale },
      { name: 'Audit & Supervision', href: '/audit', icon: ShieldAlert },
      { name: 'System Settings', href: '/settings', icon: Settings },
      { name: 'Roles & Permissions', href: '/settings/roles', icon: Shield },
      { name: 'Audit Logs', href: '/settings/audit-logs', icon: FileText },
      { name: 'Developer API', href: '/developers/api', icon: Code2 },
      { name: 'Help Center', href: '/help', icon: HelpCircle },
    ]
  }
];

function NavGroup({ group, pathname }: { group: any, pathname: string }) {
  const isActiveGroup = group.items.some((item: any) => pathname === item.href || pathname.startsWith(`${item.href}/`));
  
  // Dashboard is a special case because it's '/'
  const isSpecialDashboardMatch = (group.title === 'Overview' || group.title === 'Overview & Command') && pathname === '/';
  
  const [isOpen, setIsOpen] = useState(isActiveGroup || isSpecialDashboardMatch);

  // Auto-expand if a child becomes active
  useEffect(() => {
    if (isActiveGroup || isSpecialDashboardMatch) {
      setIsOpen(true);
    }
  }, [pathname, isActiveGroup, isSpecialDashboardMatch]);

  return (
    <div className="mb-2">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full flex items-center justify-between px-3 py-2 text-sm font-semibold rounded-md transition-colors ${
          isActiveGroup || isSpecialDashboardMatch
            ? 'text-white'
            : 'text-gray-400 hover:text-white hover:bg-slate-800'
        }`}
      >
        <div className="flex items-center">
          <group.icon className="w-5 h-5 mr-3 opacity-70" />
          {group.title}
        </div>
        {isOpen ? (
          <ChevronDown className="w-4 h-4 opacity-50" />
        ) : (
          <ChevronRight className="w-4 h-4 opacity-50" />
        )}
      </button>
      
      {isOpen && (
        <div className="mt-1 ml-4 space-y-1 border-l border-slate-700 pl-2">
          {group.items.map((item: any) => {
            // Exact match for Dashboard, prefix match for others (so /hr/leave matches /hr but we want exact for nav)
            // Wait, for navigation, we usually want exact match.
            const isActive = item.href === '/' ? pathname === '/' : pathname === item.href || pathname.startsWith(`${item.href}/`);
            
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-gray-300 hover:bg-slate-700 hover:text-white'
                }`}
              >
                <item.icon className={`w-4 h-4 mr-3 ${isActive ? 'opacity-100' : 'opacity-70'}`} />
                {item.name}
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

  // Do not render shell for login page
  if (pathname === '/login') {
    return <>{children}</>;
  }

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-slate-950 transition-colors">
      {/* Mobile Sidebar overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-gray-900 bg-opacity-80 md:hidden transition-opacity"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-slate-900 text-white shadow-xl transform transition-transform duration-300 ease-in-out md:static md:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between h-16 px-4 bg-slate-950 border-b border-slate-800">
          <Link href="/" className="flex items-center gap-2.5">
            <CompanyLogo size={36} className="shadow-md" showRing />
            <div className="flex flex-col">
              <span className="text-sm font-black tracking-tight text-white flex items-center gap-1">
                TNT ERP <span className="text-[10px] font-mono text-cyan-400 font-normal">v2.0</span>
              </span>
              <span className="text-[9px] font-semibold text-slate-400 tracking-wider uppercase truncate max-w-[150px]">
                Construction &amp; Trading
              </span>
            </div>
          </Link>
          <button onClick={() => setSidebarOpen(false)} className="md:hidden">
            <X className="w-6 h-6 text-gray-400 hover:text-white" />
          </button>
        </div>
        <div className="px-3 py-6 space-y-1 overflow-y-auto h-[calc(100vh-4rem)] custom-scrollbar">
          {navigationGroups.map((group) => (
            <NavGroup key={group.title} group={group} pathname={pathname} />
          ))}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex flex-col flex-1 w-0 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between h-16 px-4 bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-slate-800 shadow-sm z-10 transition-colors">
          <button
            onClick={() => setSidebarOpen(true)}
            className="text-gray-500 hover:bg-gray-100 p-2 rounded-md md:hidden focus:outline-none transition-colors mr-4"
          >
            <Menu className="w-6 h-6" />
          </button>
          
          <div className="flex-1 flex justify-between items-center">
            <div className="flex-1 flex items-center max-w-2xl">
              <GlobalSearch />
            </div>
            <div className="flex items-center gap-3">
              <EthiopianDateTimeWidget />
              {session?.user && (
                <div className="flex items-center space-x-4">
                  <div className="flex flex-col text-right hidden sm:flex">
                    <span className="text-sm font-bold text-gray-900 dark:text-white">
                      {session.user.name} 
                    </span>
                    <span className="text-xs text-blue-600 dark:text-blue-400 font-medium">
                      {(session.user as any).role}
                    </span>
                  </div>
                  <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold border border-blue-200">
                    {session.user.name?.charAt(0) || 'U'}
                  </div>
                  <div className="h-6 w-px bg-gray-300 dark:bg-slate-700 mx-2"></div>
                  <NotificationsBell />
                  <ThemeToggle />
                  <div className="h-6 w-px bg-gray-300 dark:bg-slate-700 mx-2"></div>
                  <button 
                    onClick={() => signOut()}
                    className="text-sm font-medium text-red-600 hover:text-red-800 hover:bg-red-50 px-3 py-1.5 rounded-md transition-colors"
                  >
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Main Area */}
        <main className="flex-1 relative overflow-y-auto focus:outline-none bg-gray-50 dark:bg-slate-950 transition-colors">
          <div className="py-8 px-4 sm:px-6 md:px-8 max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
      
      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background-color: #334155;
          border-radius: 20px;
        }
      `}} />
    </div>
  );
}

"use client";

import React, { useState } from 'react';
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
  LogOut,
  Menu,
  X,
  Globe,
  Truck,
  Wrench,
  ShoppingCart, ShieldAlert, Building, LineChart, Shield, Code2, HelpCircle
} from 'lucide-react';

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'My Approvals', href: '/approvals', icon: LayoutDashboard },
  { name: 'Project Admin', href: '/projects', icon: Briefcase },
  { name: 'Audit & Supervision', href: '/audit', icon: ShieldAlert },
  { name: 'Document Vault', href: '/documents', icon: FileText },
  { name: 'Material Mgmt', href: '/materials', icon: Package },
  { name: 'Import/Export', href: '/import-export', icon: Globe },
  { name: 'Fleet Mgmt', href: '/fleet', icon: Truck },
  { name: 'Equipment Admin', href: '/equipment', icon: Package },
  { name: 'Fixed Assets', href: '/fixed-assets', icon: Building, LineChart, Shield, Code2, HelpCircle },
  { name: 'Contract Admin', href: '/contracts', icon: FileText },
  { name: 'Procurement', href: '/procurement', icon: ShoppingCart, ShieldAlert, Building, LineChart, Shield, Code2, HelpCircle },
  { name: 'General Service - Health', href: '/general-service/health', icon: Wrench },
  { name: 'General Service - Facilities', href: '/general-service/facilities', icon: Wrench },
  { name: 'Audit & Supervision', href: '/audit', icon: ShieldAlert },
  { name: 'Budget & Finance', href: '/finance', icon: FileText },
  { name: 'Business Intelligence', href: '/analytics', icon: LineChart },
  { name: 'Enterprise Reports', href: '/reports', icon: FileText },
  { name: 'HR & Users', href: '/hr', icon: Users },
  { name: 'HR - Payroll', href: '/hr/payroll', icon: Users },
  { name: 'HR - Leave', href: '/hr/leave', icon: Users },
  { name: 'HR - Recruitment', href: '/hr/recruitment', icon: Users },
  { name: 'System Settings', href: '/settings', icon: Settings },
  { name: 'Roles & Permissions', href: '/settings/roles', icon: Shield },
  { name: 'Audit Logs', href: '/settings/audit-logs', icon: Shield },
  { name: 'Developer API', href: '/developers/api', icon: Code2 },
  { name: 'Help Center', href: '/help', icon: HelpCircle },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();
  const { data: session } = useSession();

  // Do not render shell for login page
  if (pathname === '/login') {
    return <>{children}</>;
  }

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Mobile Sidebar overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-gray-600 bg-opacity-75 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-white transform transition-transform duration-300 ease-in-out md:static md:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between h-16 px-4 bg-slate-950">
          <span className="text-xl font-bold">TNT ERP System</span>
          <button onClick={() => setSidebarOpen(false)} className="md:hidden">
            <X className="w-6 h-6 text-gray-400" />
          </button>
        </div>
        <div className="px-2 py-4 space-y-1">
          {navigation.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center px-3 py-2 text-sm font-medium rounded-md ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-300 hover:bg-slate-700 hover:text-white'
                }`}
              >
                <item.icon className="w-5 h-5 mr-3" />
                {item.name}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex flex-col flex-1 w-0 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between h-16 px-4 bg-white border-b border-gray-200">
          <button
            onClick={() => setSidebarOpen(true)}
            className="text-gray-500 md:hidden focus:outline-none"
          >
            <Menu className="w-6 h-6" />
          </button>
          
          <div className="flex-1 px-4 flex justify-between">
            <div className="flex-1 flex items-center">
              {/* Search or breadcrumbs could go here */}
            </div>
            <div className="flex items-center gap-4">
              {session?.user && (
                <>
                  <span className="text-sm font-medium text-gray-700">
                    {session.user.name} 
                    <span className="text-xs text-gray-500 ml-1">({(session.user as any).role})</span>
                  </span>
                  <button 
                    onClick={() => signOut()}
                    className="text-sm font-medium text-red-600 hover:text-red-800"
                  >
                    Sign out
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Main Area */}
        <main className="flex-1 relative overflow-y-auto focus:outline-none">
          <div className="py-6 px-4 sm:px-6 md:px-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

"use client";

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';
import { filterNavigationGroups, getUserPermittedModules, NavGroupDef } from '@/lib/rbac';
import {
  LayoutDashboard,
  Briefcase,
  Package,
  FileText,
  Users,
  User,
  LogOut,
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
  FileCheck2,
  Building2,
  HardHat,
  Bell,
  Scale,
  Layers,
  DollarSign,
  Gavel,
  Award,
  Clock,
  Printer,
  Calendar,
  Receipt,
  ArrowRightLeft,
  ShieldCheck,
  Fuel,
  UserCheck,
  Sparkles,
  TrendingUp,
  TrendingDown,
  CheckCircle2,
  Landmark,
  Calculator,
  Search,
  Trash2,
  Sun,
  Moon,
  LayoutGrid,
  Lock,
  Headphones,
  Laptop,
  Wifi,
  Monitor,
  CreditCard,
  GitMerge,
  BarChart3,
} from 'lucide-react';
import { CompanyLogo } from '@/components/common/CompanyLogo';
import { useCompanySettings } from '@/components/common/useCompanySettings';
import { GlobalSearch } from './GlobalSearch';
import { ProjectScopeSwitcher } from './ProjectScopeSwitcher';
import { ThemeToggle } from '../providers/ThemeToggle';
import { useTheme } from '../providers/ThemeProvider';
import { NotificationsBell } from './NotificationsBell';
import { EthiopianDateTimeWidget } from '../common/EthiopianDateTimeWidget';
import { Breadcrumbs } from './Breadcrumbs';
import { NetworkStatusBadge } from '@/components/common/NetworkStatusBadge';
import { SystemTourModal } from '@/components/common/SystemTourModal';
import { DisplayStudioButton } from '@/components/common/DisplayStudioModal';

const navigationGroups: NavGroupDef[] = [
  {
    title: 'Overview & Command',
    icon: LayoutDashboard,
    items: [
      { name: 'Command Center', href: '/', icon: LayoutDashboard, amharic: 'ዋና ዳሽቦርድ' },
      { name: 'Executive Approvals', href: '/approvals', icon: ClipboardCheck, amharic: 'የማጽደቂያ ማዕከል', badge: 'Hub' },
      { name: 'Alerts & Monitoring', href: '/notifications', icon: Bell, amharic: 'ማሳሰቢያዎች' },
      { name: 'Business Intelligence', href: '/analytics', icon: LineChart, amharic: 'የስራ አፈፃፀም ትንተና' },
      { name: 'Enterprise Reports', href: '/reports', icon: FileText, amharic: 'አጠቃላይ ሪፖርቶች' },
      { name: 'Smart List Reports', href: '/reports/smart-list', icon: LayoutGrid, amharic: 'ዘመናዊ የሪፖርት ዝርዝር', badge: 'Smart' },
      { name: 'Scheduled Reports', href: '/reports/scheduled', icon: Calendar, amharic: 'የታቀዱ ሪፖርቶች', badge: 'Cron' },
      { name: '30-Col Cost Breakdown', href: '/reports/cost-breakdown', icon: Calculator, amharic: 'የዋጋና ወጪ ትንተና ሪፖርት', badge: '30-Col' },
      { name: 'Help & User Guide', href: '/help', icon: HelpCircle, amharic: 'የአጠቃቀም መመሪያ' },
    ]
  },
  {
    title: 'Projects & Site Operations',
    icon: HardHat,
    items: [
      { name: 'Projects Directory', href: '/projects', icon: HardHat, amharic: 'የፕሮጀክቶች መዝገብ' },
      { name: 'BOQ & Costing', href: '/boq-items', icon: Calculator, badge: 'BOQ', amharic: 'የዋጋ ዝርዝር እና ወጪ ትንተና' },
      { name: 'Actual Cost Tracking', href: '/actual-costs', icon: DollarSign, badge: 'ACT', amharic: 'የተጨባጭ ወጪዎች መዝገብ' },
      { name: 'Cost Variance (Budget vs Actual)', href: '/actual-costs/variance', icon: TrendingDown, badge: 'VAR', amharic: 'የበጀትና ወጪ ልዩነት ትንተና' },
      { name: 'Joint Measurements & Take-Off', href: '/projects/measurements', icon: Scale, badge: 'MS-01', amharic: 'የጋራ ልኬት እና ቴክኦፍ ሰነድ' },
      { name: 'Site Daily Diary', href: '/projects/diary', icon: ClipboardCheck, badge: 'OF-028', amharic: 'የሳይት ዕለታዊ ማስታወሻ' },
      { name: 'Site Instructions (SI)', href: '/projects/instructions', icon: FileCheck2, badge: 'SI-01', amharic: 'የሳይት ትዕዛዝ መዝገብ' },
      { name: 'Site Quality & Lab Tests', href: '/projects/quality', icon: CheckCircle2, badge: 'QC-01', amharic: 'የጥራትና ላብራቶሪ ምርመራ' },
    ]
  },
  {
    title: 'Contracts & Commercial (FIDIC)',
    icon: Briefcase,
    items: [
      { name: 'Tenders & Bidding', href: '/contracts/bids', icon: Briefcase, amharic: 'ጨረታዎችና ግምገማ' },
      { name: 'Prime Contracts Admin', href: '/contracts', icon: FileText, amharic: 'የኮንትራት መዝገብ' },
      { name: 'Subcontract Agreements', href: '/contracts/subcontracts', icon: FileCheck2, badge: 'SUB-01', amharic: 'የንዑስ ተቋራጮች ውል' },
      { name: 'Bank Guarantees & Bonds', href: '/contracts/guarantees', icon: Landmark, badge: 'BG-01', amharic: 'የባንክ ዋስትናዎች' },
      { name: 'Contractor Claims & EOT', href: '/contracts/claims', icon: Gavel, badge: 'Cl. 20.1', amharic: 'የተጨማሪ ጊዜና ክፍያ ጥያቄ' },
      { name: 'Weekly Contractual Follow-up', href: '/contracts/cad-followup', icon: Calendar, badge: 'CAD-01', amharic: 'ሳምንታዊ የኮንትራት ክትትል' },
      { name: 'Disputes & DAB Adjudication', href: '/contracts/disputes', icon: Scale, badge: 'DAB-01', amharic: 'የሙግትና ዳኝነት ቦርድ' },
      { name: 'Interim Certificates (IPC)', href: '/contracts/certificates', icon: Award, badge: 'OF-060', amharic: 'ጊዜያዊ ክፍያ ማረጋገጫ' },
      { name: 'Advance Recovery & APG', href: '/contracts/advance', icon: DollarSign, badge: '14.2', amharic: 'የቅድሚያ ክፍያ ማካካሻ' },
      { name: 'Contra-Charges & Debits', href: '/contracts/contra-charges', icon: Scale, badge: 'OF-056', amharic: 'የተቀናሽ ሂሳቦች' },
      { name: 'Delay Penalties & LD', href: '/contracts/penalties', icon: Clock, badge: 'OF-058', amharic: 'የመዘግየት ቅጣት' },
      { name: 'Variation Orders', href: '/contracts/variations', icon: TrendingUp, badge: 'OF-059', amharic: 'የስራ ለውጥ ትዕዛዞች' },
      { name: 'Price Escalation & PA', href: '/contracts/escalation', icon: TrendingUp, badge: 'PA-01', amharic: 'የዋጋ ማስተካከያ' },
      { name: 'Taking-Over Handover', href: '/contracts/taking-over', icon: Award, badge: 'TOC-01', amharic: 'የስራ ርክክብ ሰነድ' },
      { name: 'Performance Certificate', href: '/contracts/performance-certificate', icon: Award, badge: 'FPC-01', amharic: 'የብቃት ማረጋገጫ' },
      { name: 'Prime Final Statements', href: '/contracts/final-payment', icon: CheckCircle2, badge: 'FPC-02', amharic: 'የመጨረሻ ሂሳብ ማጠቃለያ' },
      { name: 'Subcontractor Retention', href: '/contracts/retention', icon: ShieldCheck, badge: 'FIDIC', amharic: 'የንዑስ ተቋራጮች ዋስትና' },
      { name: 'Subcontractor Final Accounts', href: '/contracts/final-account', icon: Receipt, badge: 'OF-061', amharic: 'የንዑስ ተቋራጭ መጨረሻ ሂሳብ' },
    ]
  },
  {
    title: 'Document Vault & Security',
    icon: ShieldCheck,
    items: [
      { name: 'Document Vault Archival', href: '/documents', icon: FileText, amharic: 'የተማከለ ሰነድ ማህደር' },
      { name: 'Digital Pads Studio', href: '/documents/pads', icon: Receipt, badge: 'Pads', amharic: 'ዲጂታል ሰነዶች ማዘጋጃ' },
      { name: 'Document Security & Verification', href: '/verify', icon: ShieldCheck, badge: 'QR', amharic: 'የሰነድ ማረጋገጫ' },
    ]
  },
  {
    title: 'Heavy Equipment & Machinery',
    icon: Wrench,
    items: [
      { name: 'Equipment Master Register', href: '/equipment', icon: Wrench, amharic: 'የማሽነሪዎች መዝገብ' },
      { name: 'Division Reports & Command', href: '/equipment/reports', icon: BarChart3, badge: 'EAMD', amharic: 'የመምሪያ ሪፖርቶችና ኮማንድ' },
      { name: 'Deployment & Hours Tracking', href: '/equipment/deployment', icon: Layers, amharic: 'የማሽነሪ ስምሪትና ሰዓት' },
      { name: 'Equipment Rentals & EPCs', href: '/equipment/rentals', icon: FileText, badge: 'EPC', amharic: 'የኪራይ ውሎችና ክፍያዎች' },
      { name: 'Maintenance & Job Cards', href: '/equipment/maintenance', icon: Wrench, badge: 'JC', amharic: 'የጥገና ስራ ካርዶች' },
    ]
  },
  {
    title: 'Fleet Logistics & Fuel',
    icon: Truck,
    items: [
      { name: 'Fleet Dispatch & Waybills', href: '/fleet/dispatch', icon: Truck, amharic: 'የተሽከርካሪ ስምሪትና ዌይቢል' },
      { name: 'Fuel Logistics & Bowsers', href: '/equipment/fuel', icon: Fuel, amharic: 'የነዳጅ ስርጭት ቁጥጥር' },
      { name: 'Fleet Overview & Telemetry', href: '/fleet', icon: Truck, amharic: 'የተሽከርካሪዎች ሁኔታ' },
    ]
  },
  {
    title: 'Materials & Supply Chain',
    icon: ShoppingCart,
    items: [
      { name: 'Material Requisitions (MR/SR)', href: '/materials/requests', icon: Package, badge: 'MR', amharic: 'የሳይት እቃ መጠየቂያ' },
      { name: 'Purchase Requisitions (PR)', href: '/procurement/requisitions', icon: ClipboardCheck, badge: 'PR', amharic: 'የግዢ መጠየቂያ' },
      { name: 'Quotations & RFQ Analysis', href: '/procurement/quotations', icon: Scale, badge: 'RFQ', amharic: 'የዋጋ ማወዳደሪያ' },
      { name: 'Purchase Orders (PO)', href: '/procurement/orders', icon: ShoppingCart, badge: 'PO', amharic: 'የግዢ ትዕዛዞች' },
      { name: 'Central Inventory & Stores', href: '/materials/inventory', icon: Package, badge: 'M-19', amharic: 'የእቃ ግምጃ ቤት መዝገብ' },
      { name: 'Material & Asset Disposal', href: '/materials/disposal', icon: Trash2, badge: 'MD-01', amharic: 'የተወገዱ እቃዎች መዝገብ' },
      { name: 'Daily Deliveries Register', href: '/materials/deliveries', icon: Truck, badge: 'OF-033', amharic: 'ዕለታዊ ገቢ እቃዎች' },
      { name: 'Approved Vendors Directory', href: '/procurement/vendors', icon: Building2, amharic: 'የተፈቀዱ አቅራቢዎች' },
      { name: 'Material Master Catalog', href: '/materials', icon: Layers, amharic: 'የእቃዎች ዝርዝር' },
      { name: 'Import/Export & Letter of Credit', href: '/import-export', icon: Globe, badge: 'LC', amharic: 'የውጭ ሀገር ግዢና ኤልሲ' },
    ]
  },
  {
    title: 'Finance & Treasury',
    icon: Scale,
    items: [
      { name: 'General Ledger & Trial Balance', href: '/finance/ledger', icon: Wallet, amharic: 'ዋና የሂሳብ መዝገብ' },
      { name: 'Financial Statements (P&L/BS)', href: '/finance/statements', icon: Scale, badge: 'IFRS', amharic: 'የፋይናንስ ሪፖርቶች' },
      { name: 'MoREV Tax & E-Invoice (Dir. 1142)', href: '/finance/declarations', icon: ShieldCheck, badge: 'e-Tax', amharic: 'የገቢዎች ታክስና ኤሌክትሮኒክ ደረሰኝ' },
      { name: 'Fiscal & Inventory Closing', href: '/finance/closing', icon: Lock, badge: 'Admin', amharic: 'የሒሳብና ክምችት ዝግት' },
      { name: 'Accounts Receivable (CR-01)', href: '/finance/receivables', icon: TrendingUp, amharic: 'የሚሰበሰቡ ሂሳቦች' },
      { name: 'Accounts Payable (PV-01)', href: '/finance/payables', icon: Receipt, amharic: 'የሚከፈሉ ሂሳቦች' },
      { name: 'Non-Inventory Payments & Advances', href: '/finance/non-inventory', icon: CreditCard, badge: 'NIP', amharic: 'የስራ ማስኬጃና አበል ክፍያዎች' },
      { name: 'Bank Reconciliation (BR-01)', href: '/finance/reconciliation', icon: Landmark, amharic: 'የባንክ ሂሳብ ማስታረቂያ' },
      { name: 'Cheque Payments & Bank Checks', href: '/finance/checks', icon: Printer, badge: 'Banking', amharic: 'የቼክ ክፍያዎችና ባንክ ቼክ' },
      { name: 'Site Imprest & Petty Cash', href: '/finance/petty-cash', icon: DollarSign, amharic: 'ፔቲ ካሽና ሳይት ወጪ' },
      { name: 'Budget Control & Ceilings', href: '/finance/budget', icon: DollarSign, amharic: 'የበጀት ቁጥጥር' },
      { name: 'Treasury & Bank Accounts', href: '/finance', icon: FileText, amharic: 'የባንክ ሂሳቦች' },
    ]
  },
  {
    title: 'Human Resources & Payroll',
    icon: Users,
    items: [
      { name: 'Workforce Operations Hub', href: '/hr', icon: Users, amharic: 'የሰው ኃይል ማዕከል' },
      { name: 'Organization & Grade Bands', href: '/hr/organization', icon: Award, badge: 'OM-01', amharic: 'ድርጅታዊ መዋቅርና እርከን' },
      { name: 'Employee Directory', href: '/hr/directory', icon: Users, amharic: 'የሰራተኞች ማውጫ' },
      { name: 'Personnel Actions & Mobility', href: '/hr/actions', icon: ArrowRightLeft, amharic: 'የሰራተኞች ዝውውር' },
      { name: 'Timesheet & Attendance', href: '/hr/timesheet', icon: Clock, amharic: 'የስራ ሰዓትና አቴንዳንስ' },
      { name: 'Daily Manpower Report (DMR)', href: '/hr/manpower', icon: HardHat, badge: 'DMR-01', amharic: 'የዕለታዊ የሰው ኃይል ሪፖርት' },
      { name: 'Payroll Processing & Slips', href: '/hr/payroll', icon: Wallet, badge: 'Payroll', amharic: 'ደመወዝ ክፍያና ፔይስሊፕ' },
      { name: 'Staff Finance & Payroll Profiles', href: '/finance/payroll-profiles', icon: CreditCard, badge: 'Dossier', amharic: 'የደመወዝ መዝገብና ፕሮፋይል' },
      { name: 'Employee Loans & Advances', href: '/hr/loans', icon: DollarSign, badge: 'Loans', amharic: 'የሠራተኞች ብድርና ቅድመ-ክፍያ' },
      { name: 'Leave Management', href: '/hr/leave', icon: Users, amharic: 'የፈቃድ አስተዳደር' },
      { name: 'Annual Leave Roster', href: '/hr/leave/roster', icon: Calendar, badge: 'AL-01', amharic: 'የዓመት ፈቃድ እቅድ' },
      { name: 'Disciplinary & Conduct', href: '/hr/discipline', icon: Gavel, amharic: 'የስነ-ምግባር እርምጃዎች' },
      { name: 'Clearance & Exit', href: '/hr/clearance', icon: Award, badge: 'TC-01', amharic: 'የክሊራንስ ሰነድ' },
      { name: 'Recruitment & Onboarding', href: '/hr/recruitment', icon: Users, amharic: 'ቅጥርና ምልመላ' },
      { name: 'Official Letters (Amharic)', href: '/hr/letters', icon: FileText, amharic: 'ይፋዊ ደብዳቤዎች' },
    ]
  },
  {
    title: 'HSE & General Services',
    icon: Building2,
    items: [
      { name: 'General Services Hub', href: '/general-service', icon: Building2, amharic: 'አጠቃላይ አገልግሎቶች' },
      { name: 'Fixed Assets Register', href: '/fixed-assets', icon: Building, amharic: 'ቋሚ ንብረቶች መዝገብ' },
      { name: 'Facilities & Utilities', href: '/general-service/facilities', icon: Building, amharic: 'የቢሮና ካምፕ መገልገያዎች' },
      { name: 'Health Claims (OSH)', href: '/general-service/health', icon: ShieldAlert, amharic: 'የህክምና ወጪ ማካካሻ' },
      { name: 'Safety Incidents (SAF-01)', href: '/hse/incidents', icon: ShieldAlert, amharic: 'የአደጋ መዝገብ' },
      { name: 'Toolbox Talks & Audits', href: '/hse/toolbox', icon: HardHat, badge: 'OF-071', amharic: 'የደህንነት ውይይቶች' },
    ]
  },
  {
    title: 'ICT & IT Support',
    icon: Headphones,
    items: [
      { name: 'ICT Helpdesk & Support', href: '/ict', icon: Headphones, badge: 'Helpdesk', amharic: 'የአይሲቲ ድጋፍና ሄልፕዴስክ' },
      { name: 'ICT Asset Register', href: '/ict?tab=assets', icon: Laptop, amharic: 'የአይቲ ዕቃዎች መዝገብ' },
      { name: 'Maintenance & Repairs', href: '/ict?tab=maintenance', icon: Wrench, amharic: 'የአይቲ ጥገናና ቁጥጥር' },
      { name: 'ICT Store & Parts', href: '/ict?tab=inventory', icon: Package, amharic: 'የአይሲቲ መለዋወጫ ዕቃዎች' },
      { name: 'Site Infrastructure & CCTV', href: '/ict?tab=installations', icon: Wifi, amharic: 'የኔትወርክና ካሜራ ዝርጋታ' },
    ]
  },
  {
    title: 'Admin & Security',
    icon: Shield,
    items: [
      { name: 'User Management', href: '/settings/users', icon: UserCheck, amharic: 'የተጠቃሚዎች መለያ' },
      { name: 'Roles & Access Control', href: '/settings/roles', icon: Shield, badge: 'RBAC', amharic: 'ሚናዎችና ፈቃዶች' },
      { name: 'Workflow & Approvals Config', href: '/settings/workflows', icon: GitMerge, badge: 'Engine', amharic: 'የፍቃድ ሂደት መቆጣጠሪያ' },
      { name: 'Tax Rates & Policies', href: '/settings/taxes', icon: Scale, amharic: 'የግብር ተመኖች' },
      { name: 'Audit & Supervision', href: '/audit', icon: ShieldAlert, amharic: 'የኦዲት ክትትል' },
      { name: 'System Settings', href: '/settings', icon: Settings, amharic: 'የሲስተም ቅንብሮች' },
      { name: 'Audit Logs Stream', href: '/settings/audit-logs', icon: FileText, amharic: 'የስራ ክንውን መዝገብ' },
      { name: 'Developer API Docs', href: '/developers/api', icon: Code2, badge: 'API', amharic: 'የኤፒአይ ማዕከል' },
    ]
  }
];

function NavGroup({
  group,
  pathname,
  filterQuery,
}: {
  group: any;
  pathname: string;
  filterQuery: string;
}) {
  const isFiltering = filterQuery.trim().length > 0;

  // Filter items in real time based on user query
  const displayedItems = useMemo(() => {
    if (!isFiltering) return group.items;
    const q = filterQuery.toLowerCase();
    return group.items.filter(
      (item: any) =>
        item.name.toLowerCase().includes(q) ||
        (item.badge && item.badge.toLowerCase().includes(q)) ||
        (item.amharic && item.amharic.toLowerCase().includes(q)) ||
        item.href.toLowerCase().includes(q)
    );
  }, [group.items, filterQuery, isFiltering]);

  const isActiveGroup = group.items.some(
    (item: any) => pathname === item.href || (item.href !== '/' && pathname.startsWith(`${item.href}/`))
  );
  const isSpecialDashboardMatch =
    (group.title === 'Overview' || group.title === 'Overview & Command') &&
    pathname === '/';

  const [isOpen, setIsOpen] = useState(
    isFiltering || isActiveGroup || isSpecialDashboardMatch
  );

  useEffect(() => {
    if (isFiltering || isActiveGroup || isSpecialDashboardMatch) {
      setIsOpen(true);
    }
  }, [pathname, isActiveGroup, isSpecialDashboardMatch, isFiltering]);

  // If user is searching and no items match in this group, hide group entirely
  if (isFiltering && displayedItems.length === 0) {
    return null;
  }

  return (
    <div className="mb-2">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full flex items-center justify-between px-3 py-2 text-xs font-black uppercase tracking-wider rounded-xl transition-all ${
          isActiveGroup || isSpecialDashboardMatch
            ? 'text-amber-400 bg-slate-800/60 shadow-xs'
            : 'text-amber-400/90 hover:text-amber-300 hover:bg-slate-800/40'
        }`}
      >
        <div className="flex items-center gap-2.5 truncate">
          <group.icon className="w-4 h-4 text-amber-400 shrink-0" />
          <span className="truncate">{group.title}</span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-[10px] text-amber-400/70 font-mono font-bold">
            {displayedItems.length}
          </span>
          {isOpen ? (
            <ChevronDown className="w-3.5 h-3.5 text-amber-400/70" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 text-amber-400/70" />
          )}
        </div>
      </button>

      {isOpen && (
        <div className="mt-1 ml-3 space-y-0.5 border-l-2 border-slate-800/80 pl-2">
          {displayedItems.map((item: any) => {
            const isActive =
              item.href === '/'
                ? pathname === '/'
                : pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between px-3 py-2 text-xs rounded-xl transition-all group ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-sm font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/50'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <item.icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-white' : 'text-slate-400 group-hover:text-amber-300'
                    }`}
                  />
                  <div className="flex flex-col min-w-0">
                    <span className="truncate font-medium text-xs leading-tight">
                      {item.name}
                    </span>
                    {item.amharic && (
                      <span className="truncate text-[10px] text-slate-500 group-hover:text-slate-300 leading-tight">
                        {item.amharic}
                      </span>
                    )}
                  </div>
                </div>

                {item.badge && (
                  <span
                    className={`ml-2 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold shrink-0 ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-800 text-slate-400 group-hover:text-amber-300 group-hover:bg-amber-950/40 border border-slate-700/50'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

function SidebarThemeToggle() {
  const { theme, setTheme } = useTheme();
  return (
    <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
      <button
        type="button"
        onClick={() => setTheme("light")}
        className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg font-medium transition-all ${
          theme === "light"
            ? "bg-slate-800 text-white shadow-xs"
            : "text-slate-400 hover:text-white"
        }`}
      >
        <Sun className="w-3.5 h-3.5" />
        <span>Light</span>
      </button>
      <button
        type="button"
        onClick={() => setTheme("dark")}
        className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg font-medium transition-all ${
          theme === "dark"
            ? "bg-blue-600 text-white shadow-xs"
            : "text-slate-400 hover:text-white"
        }`}
      >
        <Moon className="w-3.5 h-3.5" />
        <span>Dark</span>
      </button>
    </div>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarFilter, setSidebarFilter] = useState('');
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const { data: session } = useSession();
  const companySettings = useCompanySettings();

  const isSystemAdmin = useMemo(() => {
    const roleCode = (session?.user as any)?.roleCode;
    const roleName = ((session?.user as any)?.role || "").toLowerCase();
    return roleCode === "ROLE_SYS_ADMIN" || roleName.includes("admin");
  }, [session?.user]);

  // Close user profile dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Close user dropdown on route change
  useEffect(() => {
    setIsUserMenuOpen(false);
  }, [pathname]);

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
    <div className="flex h-screen bg-[#F8FAFC] dark:bg-[#0B0F19] text-slate-900 dark:text-slate-100 transition-colors relative overflow-hidden print:h-auto print:min-h-0 print:overflow-visible print:bg-white print:text-black print:block print:w-full">
      {/* Mobile Sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/80 backdrop-blur-xs md:hidden transition-opacity print:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Modern High-End Sidebar */}
      <aside
        data-sidebar
        className={`sidebar fixed inset-y-0 left-0 z-50 w-72 bg-[#0F172A] text-white shadow-xl border-r border-slate-800 transform transition-transform duration-300 ease-in-out md:static md:translate-x-0 flex flex-col print:hidden ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Banner */}
        <div className="flex items-center justify-between min-h-[4.5rem] py-2 px-4 bg-[#0F172A] border-b border-slate-800">
          <Link href="/" className="flex items-center gap-3 group min-w-0">
            <CompanyLogo size={40} src={companySettings.logoUrl} className="rounded-xl shrink-0" showRing />
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-xs font-black tracking-tight text-white leading-tight group-hover:text-amber-400 transition-colors truncate">
                  {companySettings.companyNameEn}
                </span>
              </div>
              <span className="text-[10px] font-bold text-amber-400 leading-tight truncate">
                {companySettings.companyNameAm}
              </span>
              <span className="text-[9px] font-medium text-slate-400 leading-tight truncate">
                {companySettings.mottoEn}
              </span>
            </div>
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="md:hidden p-1 text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User Persona Profile Card in Sidebar (Links directly to Personal Account) */}
        {session?.user && (
          <Link
            href="/settings/profile"
            className="mx-3 mt-3 mb-1 p-2.5 rounded-xl bg-[#172033] hover:bg-[#1e2a42] border border-slate-800/80 hover:border-slate-700 shadow-xs transition-colors block group cursor-pointer"
            title="Open My Personal Profile & Account Settings"
          >
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 font-bold shrink-0">
                <ShieldCheck className="w-4 h-4 text-amber-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-white group-hover:text-blue-300 truncate leading-tight flex items-center justify-between">
                  <span>{session.user.name || "Administrator"}</span>
                  <ChevronRight className="w-3 h-3 text-slate-500 group-hover:text-white shrink-0" />
                </p>
                <div className="flex items-center gap-1 mt-0.5">
                  <span className="text-[10px] font-semibold text-amber-400 truncate">
                    {(session.user as any).role || "Admin"}
                  </span>
                  <span className="text-[8px] text-emerald-400 font-mono">• Online</span>
                </div>
              </div>
            </div>
          </Link>
        )}

        {/* User-Friendly Quick Filter Input */}
        <div className="px-3 pt-3 pb-2 border-b border-slate-800/60 bg-slate-950/40">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Quick search modules / ፈልግ..."
              value={sidebarFilter}
              onChange={(e) => setSidebarFilter(e.target.value)}
              className="w-full pl-8 pr-7 py-1.5 bg-slate-900/90 border border-slate-800 text-xs text-white placeholder-slate-500 rounded-xl focus:ring-1 focus:ring-indigo-500 outline-none transition-all"
            />
            {sidebarFilter && (
              <button
                onClick={() => setSidebarFilter('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                title="Clear filter"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
          {sidebarFilter && (
            <div className="mt-1 text-[10px] text-indigo-400 font-mono px-1">
              Filtering menus matching &ldquo;{sidebarFilter}&rdquo;
            </div>
          )}
        </div>

        {/* Navigation Group Items */}
        <div className="flex-1 px-3 py-3 space-y-1 overflow-y-auto custom-scrollbar">
          {filteredGroups.map((group) => (
            <NavGroup
              key={group.title}
              group={group}
              pathname={pathname}
              filterQuery={sidebarFilter}
            />
          ))}
          {filteredGroups.length === 0 && (
            <div className="p-4 text-center text-xs text-slate-500 italic">
              Loading authorized modules...
            </div>
          )}
        </div>

        {/* Sidebar Footer Controls & Profile */}
        <div className="p-3 border-t border-slate-800 bg-[#0F172A] space-y-2.5">
          <SidebarThemeToggle />

          <div className="flex items-center justify-between px-1 text-[10px] text-slate-400 font-medium gap-2">
            <span className="font-semibold text-slate-300 truncate">{companySettings.companyNameEn}</span>
            <span className="text-amber-400 font-mono font-bold shrink-0">v2.6</span>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex flex-col flex-1 w-0 overflow-hidden print:w-full print:max-w-none print:overflow-visible print:block">
        {/* Top Header */}
        <header
          data-topbar
          className="relative topbar bg-white dark:bg-[#0F172A] border-b border-slate-200 dark:border-slate-800 flex items-center justify-between h-16 px-4 sm:px-6 z-30 transition-colors shadow-2xs print:hidden"
        >
          <button
            onClick={() => setSidebarOpen(true)}
            className="text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 p-2 rounded-xl md:hidden focus:outline-hidden transition-colors mr-3"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex-1 flex justify-between items-center gap-4">
            <div className="flex-1 flex items-center max-w-md">
              <GlobalSearch />
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <ProjectScopeSwitcher />
              <EthiopianDateTimeWidget />
              <NetworkStatusBadge />
              <SystemTourModal />

              {session?.user && (
                <div className="flex items-center space-x-3">
                  <NotificationsBell />
                  <DisplayStudioButton />
                  <ThemeToggle />
                  <div className="h-5 w-px bg-slate-200 dark:border-slate-800" />

                  {/* Interactive User Profile & Personal Account Dropdown */}
                  <div className="relative" ref={userMenuRef}>
                    <button
                      type="button"
                      onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                      className="flex items-center gap-2 p-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer group"
                      title="User Profile & Personal Account"
                    >
                      <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white text-xs font-black shadow-xs">
                        {session.user.name?.charAt(0) || 'U'}
                      </div>
                      <div className="flex flex-col text-left hidden sm:flex">
                        <span className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
                          {session.user.name}
                        </span>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium leading-tight">
                          {(session.user as any).role || 'Admin'}
                        </span>
                      </div>
                      <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isUserMenuOpen ? "rotate-180" : ""}`} />
                    </button>

                    {/* Dropdown Menu */}
                    {isUserMenuOpen && (
                      <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 py-2 z-50 animate-in fade-in zoom-in-95 duration-100">
                        {/* Header Identity */}
                        <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800">
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {session.user.name}
                          </p>
                          <p className="text-[11px] text-slate-500 font-mono truncate">
                            {session.user.email || session.user.username || "Authorized User"}
                          </p>
                          <span className="inline-block mt-1 text-[9px] font-bold px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 font-mono">
                            {(session.user as any).role || 'Admin'}
                          </span>
                        </div>

                        {/* Navigation Options */}
                        <div className="py-1 text-xs">
                          <Link
                            href="/settings/profile"
                            onClick={() => setIsUserMenuOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-blue-950/50 hover:text-blue-600 dark:hover:text-blue-400 font-medium transition-colors"
                          >
                            <User className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                            <span>My Profile &amp; Personal Account</span>
                          </Link>

                          {isSystemAdmin && (
                            <>
                              <Link
                                href="/settings/users"
                                onClick={() => setIsUserMenuOpen(false)}
                                className="flex items-center gap-2.5 px-4 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium transition-colors"
                              >
                                <Users className="w-4 h-4 text-slate-500" />
                                <span>User Accounts Management</span>
                              </Link>

                              <Link
                                href="/settings"
                                onClick={() => setIsUserMenuOpen(false)}
                                className="flex items-center gap-2.5 px-4 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium transition-colors"
                              >
                                <Settings className="w-4 h-4 text-slate-500" />
                                <span>Enterprise System Settings</span>
                              </Link>
                            </>
                          )}
                        </div>

                        {/* Sign Out Action */}
                        <div className="pt-1 border-t border-slate-100 dark:border-slate-800">
                          <button
                            type="button"
                            onClick={() => {
                              setIsUserMenuOpen(false);
                              signOut();
                            }}
                            className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                          >
                            <LogOut className="w-4 h-4" />
                            <span>Sign out</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Main View */}
        <main className="flex-1 relative overflow-y-auto focus:outline-hidden bg-slate-50 dark:bg-[#080d1a] transition-colors print:overflow-visible print:bg-white print:p-0 print:m-0 print:w-full print:block">
          <div className="py-6 px-4 sm:px-6 md:px-8 max-w-7xl mx-auto print:max-w-none print:w-full print:p-0 print:m-0 print:block">
            {/* Interactive Breadcrumb Bar */}
            <Breadcrumbs />

            {/* Main Content */}
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

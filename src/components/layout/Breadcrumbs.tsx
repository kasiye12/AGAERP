"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronRight,
  Home,
  Briefcase,
  FileText,
  Truck,
  Wrench,
  Package,
  DollarSign,
  Users,
  UserCheck,
  ShieldCheck,
  Building2,
  HardHat,
  Scale,
  Award,
  Receipt,
  Gavel,
  ClipboardCheck,
  Calculator,
  Landmark,
  Layers,
  Fuel,
  Globe,
  Wallet,
  Calendar,
  ShieldAlert,
  Settings,
  Code2,
} from "lucide-react";

// Route metadata dictionary for human-friendly breadcrumbs & Amharic subtitles
const ROUTE_DIRECTORY: Record<
  string,
  { label: string; amharic: string; icon?: any; parentHref?: string; parentLabel?: string }
> = {
  // Overview
  "": { label: "Home", amharic: "ዋና ገጽ", icon: Home },
  "approvals": { label: "Executive Approvals", amharic: "የማጽደቂያ ማዕከል", icon: ClipboardCheck },
  "notifications": { label: "Alerts & Notifications", amharic: "ማሳሰቢያዎች", icon: ShieldAlert },
  "analytics": { label: "Business Intelligence", amharic: "ትንተናና ስታቲስቲክስ" },
  "reports": { label: "Enterprise Reports", amharic: "አጠቃላይ ሪፖርቶች" },
  "help": { label: "Help & User Guide", amharic: "የአጠቃቀም መመሪያ" },

  // Projects & Site Operations
  "projects": { label: "Projects Directory", amharic: "የፕሮጀክቶች መዝገብ", icon: HardHat },
  "projects/diary": { label: "Site Daily Diary (OF-028)", amharic: "የሳይት ዕለታዊ ማስታወሻ", parentHref: "/projects", parentLabel: "Projects" },
  "projects/instructions": { label: "Site Instructions (SI-01)", amharic: "የሳይት ትዕዛዝ መዝገብ", parentHref: "/projects", parentLabel: "Projects" },
  "projects/quality": { label: "Quality & Lab Tests (QC-01)", amharic: "የጥራትና ላብራቶሪ ምርመራ", parentHref: "/projects", parentLabel: "Projects" },
  "projects/measurements": { label: "Joint Measurements (MS-01)", amharic: "የጋራ ልኬት ሰነድ", parentHref: "/projects", parentLabel: "Projects" },
  "boq-items": { label: "BOQ & Costing", amharic: "የዋጋ ዝርዝር እና ወጪ ትንተና", icon: Calculator, parentHref: "/projects", parentLabel: "Projects" },
  "actual-costs": { label: "Actual Cost Tracking", amharic: "የተጨባጭ ወጪዎች መዝገብ", icon: DollarSign, parentHref: "/projects", parentLabel: "Projects" },
  "actual-costs/variance": { label: "Budget vs Actual Variance", amharic: "የበጀትና ወጪ ልዩነት ትንተና", icon: Calculator, parentHref: "/actual-costs", parentLabel: "Actual Costs" },

  // Contracts & Commercial (FIDIC)
  "contracts": { label: "Contracts Administration", amharic: "የኮንትራት አስተዳደር", icon: FileText },
  "contracts/bids": { label: "Tenders & Bidding", amharic: "ጨረታዎችና ግምገማ", parentHref: "/contracts", parentLabel: "Contracts" },
  "contracts/subcontracts": { label: "Subcontract Agreements (SUB-01)", amharic: "የንዑስ ተቋራጮች ውል", parentHref: "/contracts", parentLabel: "Contracts" },
  "contracts/guarantees": { label: "Bank Guarantees & Bonds (BG-01)", amharic: "የባንክ ዋስትናዎች", parentHref: "/contracts", parentLabel: "Contracts" },
  "contracts/claims": { label: "Contractor Claims & EOT (Cl. 20.1)", amharic: "የተጨማሪ ጊዜና ክፍያ ጥያቄዎች", parentHref: "/contracts", parentLabel: "Contracts" },
  "contracts/cad-followup": { label: "Weekly Contractual Follow-up (OF/TNT/CAD/01)", amharic: "ሳምንታዊ የኮንትራት ክትትል (OF/TNT/CAD/01)", parentHref: "/contracts", parentLabel: "Contracts" },
  "contracts/disputes": { label: "Disputes & DAB (Cl. 20.4)", amharic: "የሙግትና ዳኝነት ቦርድ (DAB-01)", parentHref: "/contracts", parentLabel: "Contracts" },
  "contracts/certificates": { label: "Interim Payment Certificates (IPC)", amharic: "ጊዜያዊ ክፍያ ማረጋገጫ (OF-060)", parentHref: "/contracts", parentLabel: "Contracts" },
  "contracts/retention": { label: "Subcontractor Retention (FIDIC)", amharic: "የንዑስ ተቋራጮች ዋስትና", parentHref: "/contracts", parentLabel: "Contracts" },
  "contracts/advance": { label: "Advance Recovery & APG (14.2)", amharic: "የቅድሚያ ክፍያ ማካካሻ", parentHref: "/contracts", parentLabel: "Contracts" },
  "contracts/contra-charges": { label: "Contra-Charges & Debits (OF-056)", amharic: "የተቀናሽ ሂሳቦች", parentHref: "/contracts", parentLabel: "Contracts" },
  "contracts/penalties": { label: "Delay Penalties & LD (OF-058)", amharic: "የመዘግየት ቅጣት", parentHref: "/contracts", parentLabel: "Contracts" },
  "contracts/variations": { label: "Variation Orders (OF-059)", amharic: "የስራ ለውጥ ትዕዛዞች", parentHref: "/contracts", parentLabel: "Contracts" },
  "contracts/escalation": { label: "Price Escalation (PA-01 / 13.8)", amharic: "የዋጋ ማስተካከያ ሰነድ", parentHref: "/contracts", parentLabel: "Contracts" },
  "contracts/taking-over": { label: "Taking-Over Handover (TOC-01)", amharic: "የስራ ርክክብ ሰነድ", parentHref: "/contracts", parentLabel: "Contracts" },
  "contracts/performance-certificate": { label: "Performance Cert & Handover (FPC-01)", amharic: "የብቃት ማረጋገጫ ሰነድ", parentHref: "/contracts", parentLabel: "Contracts" },
  "contracts/final-payment": { label: "Draft Final Statement & FPC (FPC-02)", amharic: "የመጨረሻ ሂሳብ ማጠቃለያ", parentHref: "/contracts", parentLabel: "Contracts" },
  "contracts/final-account": { label: "Subcontractor Final Accounts (OF-061)", amharic: "የንዑስ ተቋራጭ መጨረሻ ሂሳብ", parentHref: "/contracts", parentLabel: "Contracts" },

  // Document Vault & Verification
  "documents": { label: "Document Vault", amharic: "የተማከለ ሰነድ ማህደር", icon: FileText },
  "documents/pads": { label: "Digital Pads Studio", amharic: "ዲጂታል ቫውቸሮች", parentHref: "/documents", parentLabel: "Documents" },
  "verify": { label: "Document Security & Verification", amharic: "የሰነድ ማረጋገጫ", icon: ShieldCheck },

  // Equipment & Fleet
  "equipment": { label: "Heavy Equipment Master", amharic: "የማሽነሪዎች መዝገብ", icon: Wrench },
  "equipment/reports": { label: "Equipment Division Reports", amharic: "የማሽነሪ መምሪያ ሪፖርቶች", parentHref: "/equipment", parentLabel: "Equipment" },
  "equipment/deployment": { label: "Equipment Deployment", amharic: "የማሽነሪ ስምሪት", parentHref: "/equipment", parentLabel: "Equipment" },
  "equipment/machinery-ops": { label: "Machinery Op-Mgt & Time Register", amharic: "የኪራይ ማሽነሪዎችና ዕለታዊ ሰዓት", parentHref: "/equipment", parentLabel: "Equipment" },
  "equipment/rentals": { label: "Equipment Rentals & EPCs", amharic: "የማሽነሪ ኪራይ ውሎች", parentHref: "/equipment", parentLabel: "Equipment" },
  "equipment/fuel": { label: "Fuel Logistics & Bowsers", amharic: "የነዳጅ ስርጭት", parentHref: "/equipment", parentLabel: "Equipment" },
  "equipment/maintenance": { label: "Maintenance & Job Cards", amharic: "የጥገና ስራ ካርዶች", parentHref: "/equipment", parentLabel: "Equipment" },
  "fleet": { label: "Fleet Logistics Overview", amharic: "የተሽከርካሪዎች መረጃ", icon: Truck },
  "fleet/dispatch": { label: "Fleet Dispatch & Waybills", amharic: "የተሽከርካሪ ስምሪትና ዌይቢል", parentHref: "/fleet", parentLabel: "Fleet" },

  // Materials & Supply Chain
  "materials": { label: "Material Catalog", amharic: "የእቃዎች ዝርዝር", icon: Package },
  "materials/requests": { label: "Material Requisitions (MR/SR)", amharic: "የሳይት እቃ መጠየቂያ", parentHref: "/materials", parentLabel: "Materials" },
  "materials/inventory": { label: "Central Store & Inventory", amharic: "የእቃ ግምጃ ቤት መዝገብ", parentHref: "/materials", parentLabel: "Materials" },
  "materials/disposal": { label: "Material & Asset Disposal (MD-01)", amharic: "የተወገዱ እቃዎች መዝገብ", parentHref: "/materials", parentLabel: "Materials" },
  "materials/deliveries": { label: "Daily Deliveries (OF-033)", amharic: "ዕለታዊ ገቢ እቃዎች", parentHref: "/materials", parentLabel: "Materials" },
  "procurement/requisitions": { label: "Purchase Requisitions (PR)", amharic: "የግዢ መጠየቂያ" },
  "procurement/quotations": { label: "Quotations & RFQ Analysis", amharic: "የዋጋ ማወዳደሪያ" },
  "procurement/orders": { label: "Purchase Orders (PO)", amharic: "የግዢ ትዕዛዞች" },
  "procurement/vendors": { label: "Approved Vendors", amharic: "የተፈቀዱ አቅራቢዎች" },
  "import-export": { label: "Import/Export & LC", amharic: "የውጭ ሀገር ግዢና ኤልሲ" },

  // Finance & Treasury
  "finance": { label: "Treasury & Accounts", amharic: "የፋይናንስና ባንክ ማዕከል", icon: DollarSign },
  "finance/ledger": { label: "General Ledger & Trial Balance", amharic: "ዋና የሂሳብ መዝገብ", parentHref: "/finance", parentLabel: "Finance" },
  "finance/statements": { label: "Financial Statements (P&L/BS)", amharic: "የፋይናንስ ሪፖርቶች", parentHref: "/finance", parentLabel: "Finance" },
  "finance/receivables": { label: "Accounts Receivable", amharic: "የሚሰበሰቡ ሂሳቦች", parentHref: "/finance", parentLabel: "Finance" },
  "finance/payables": { label: "Accounts Payable", amharic: "የሚከፈሉ ሂሳቦች", parentHref: "/finance", parentLabel: "Finance" },
  "finance/reconciliation": { label: "Bank Reconciliation (BR-01)", amharic: "የባንክ ሂሳብ ማስታረቂያ", parentHref: "/finance", parentLabel: "Finance" },
  "finance/petty-cash": { label: "Site Imprest & Petty Cash", amharic: "ፔቲ ካሽና ሳይት ወጪ", parentHref: "/finance", parentLabel: "Finance" },
  "finance/budget": { label: "Budget Control & Ceilings", amharic: "የበጀት ቁጥጥር", parentHref: "/finance", parentLabel: "Finance" },

  // Human Resources
  "hr": { label: "Workforce Operations", amharic: "የሰው ኃይል አስተዳደር", icon: Users },
  "hr/organization": { label: "Organization & Grade Bands (OM-01)", amharic: "ድርጅታዊ መዋቅርና እርከን", parentHref: "/hr", parentLabel: "HR" },
  "hr/directory": { label: "Employee Directory", amharic: "የሰራተኞች ማውጫ", parentHref: "/hr", parentLabel: "HR" },
  "hr/actions": { label: "Personnel Actions & Mobility", amharic: "የሰራተኞች ዝውውር", parentHref: "/hr", parentLabel: "HR" },
  "hr/timesheet": { label: "Timesheet & Attendance", amharic: "የስራ ሰዓትና አቴንዳንስ", parentHref: "/hr", parentLabel: "HR" },
  "hr/payroll": { label: "Payroll Processing", amharic: "ደመወዝ ክፍያና ፔይስሊፕ", parentHref: "/hr", parentLabel: "HR" },
  "hr/leave": { label: "Leave Management", amharic: "የፈቃድ አስተዳደር", parentHref: "/hr", parentLabel: "HR" },
  "hr/leave/roster": { label: "Annual Leave Roster (AL-01)", amharic: "የዓመት ፈቃድ እቅድ", parentHref: "/hr", parentLabel: "HR" },
  "hr/discipline": { label: "Disciplinary & Conduct", amharic: "የስነ-ምግባር እርምጃዎች", parentHref: "/hr", parentLabel: "HR" },
  "hr/clearance": { label: "Clearance & Exit (TC-01)", amharic: "የክሊራንስ ሰነድ", parentHref: "/hr", parentLabel: "HR" },
  "hr/recruitment": { label: "Recruitment & Onboarding", amharic: "ቅጥርና ምልመላ", parentHref: "/hr", parentLabel: "HR" },
  "hr/letters": { label: "Official Letters (Amharic)", amharic: "ይፋዊ ደብዳቤዎች", parentHref: "/hr", parentLabel: "HR" },

  // General Services & HSE
  "general-service": { label: "General Services Hub", amharic: "አጠቃላይ አገልግሎቶች", icon: Building2 },
  "fixed-assets": { label: "Fixed Assets Register", amharic: "ቋሚ ንብረቶች መዝገብ" },
  "general-service/facilities": { label: "Facilities & Utilities", amharic: "የቢሮና ካምፕ መገልገያዎች", parentHref: "/general-service", parentLabel: "Services" },
  "general-service/health": { label: "Health Claims (OSH)", amharic: "የህክምና ወጪ ማካካሻ", parentHref: "/general-service", parentLabel: "Services" },
  "hse/incidents": { label: "Safety Incidents (SAF-01)", amharic: "የአደጋ መዝገብ" },
  "hse/toolbox": { label: "Toolbox Talks & Audits", amharic: "የደህንነት ውይይቶች" },

  // System & Admin
  "settings/profile": { label: "My Profile & Personal Account", amharic: "የግል መለያና መረጃ", parentHref: "/settings", parentLabel: "Settings", icon: UserCheck },
  "profile": { label: "My Profile & Personal Account", amharic: "የግል መለያና መረጃ", icon: UserCheck },
  "settings/users": { label: "User Accounts Management", amharic: "የተጠቃሚዎች መለያ", icon: Settings },
  "settings/roles": { label: "Roles & Access Control", amharic: "ሚናዎችና ፈቃዶች" },
  "settings/taxes": { label: "Tax Rates & Policies", amharic: "የግብር ተመኖች" },
  "audit": { label: "Audit & Supervision", amharic: "የኦዲት ክትትል" },
  "settings/audit-logs": { label: "Audit Logs Stream", amharic: "የስራ ክንውን መዝገብ" },
  "settings": { label: "System Configuration", amharic: "የሲስተም ቅንብሮች" },
  "developers/api": { label: "Developer API & OpenAPI", amharic: "የኤፒአይ ማዕከል" },
};

export function Breadcrumbs() {
  const pathname = usePathname();

  // Do not render breadcrumbs on landing page or login
  if (!pathname || pathname === "/" || pathname === "/login") {
    return null;
  }

  // Remove leading and trailing slashes
  const cleanPath = pathname.replace(/^\/+|\/+$/g, "");
  const segments = cleanPath.split("/");

  // Match full path or find best parent
  const currentMeta =
    ROUTE_DIRECTORY[cleanPath] || {
      label: segments[segments.length - 1]
        .replace(/-/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase()),
      amharic: "",
    };

  return (
    <nav
      aria-label="Breadcrumb Navigation"
      className="flex items-center gap-2 px-3 py-1.5 mb-4 text-xs bg-white/70 dark:bg-slate-900/60 backdrop-blur-md rounded-xl border border-slate-200/80 dark:border-slate-800/80 shadow-xs text-slate-600 dark:text-slate-300 overflow-x-auto print:hidden"
    >
      {/* Home link */}
      <Link
        href="/"
        className="flex items-center gap-1.5 font-semibold text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors shrink-0"
        title="Return to Executive Command Center"
      >
        <Home className="w-3.5 h-3.5" />
        <span>Command Center</span>
      </Link>

      <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />

      {/* Optional Parent Link */}
      {currentMeta.parentHref && currentMeta.parentLabel && (
        <>
          <Link
            href={currentMeta.parentHref}
            className="font-medium text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors shrink-0"
          >
            {currentMeta.parentLabel}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        </>
      )}

      {/* Current Active Location */}
      <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white shrink-0">
        <span className="px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-mono text-[11px] border border-blue-200/60 dark:border-blue-800/60">
          ACTIVE
        </span>
        <span>{currentMeta.label}</span>
        {currentMeta.amharic && (
          <span className="text-[11px] font-medium text-slate-400 hidden sm:inline">
            • {currentMeta.amharic}
          </span>
        )}
      </div>
    </nav>
  );
}

# TNT Construction & Trading Enterprise ERP System
## Complete System Documentation & Architectural Specification

**Version:** 2.5 (Enterprise Production Edition)  
**Location:** `/home/ks/Documents/tnt-erp`  
**License:** Proprietary - TNT Construction & Trading S.C.  
**Tech Stack:** Next.js 16 (App Router + Turbopack), TypeScript, Tailwind CSS, PostgreSQL 18, Prisma ORM, NextAuth.js

---

## 1. System Overview & Architecture

TNT ERP is an enterprise resource planning system tailored for tier-1 general construction contractors (GC-1) in Ethiopia, integrating:
- **1,327 System Requirements Specification (SRS) Rules**
- **17 Core Operational Domains**
- **114 Server-Rendered & Interactive Routes**
- **Official Ethiopian Statutory Compliance**:
  - MoREV Proclamation No. 979/2016 (Income Tax, Withholding Art. 92, Schedule 'A')
  - VAT Proclamation No. 285/2002 (15% Input/Output VAT)
  - POEPA Pension Proclamations No. 715/2011 & 1268/2022 (7% Employee + 11% Employer = 18% Remittance)
  - Labour Proclamation No. 1156/2019 (Leave Accruals, OSH, Severance)
  - Ethiopian Roads Administration (ERA) & PPPA Procurement Directives
  - FIDIC Red Book (1999/2017) & Conditions of Subcontract (2011)
  - ISO 9001:2015, ISO 14001:2015, ISO 45001:2018 Quality & Safety Standards

---

## 2. Directory Structure & Key Files

```
/home/ks/Documents/tnt-erp/
├── .env                              # Environment configuration (DATABASE_URL, NEXTAUTH_URL, secrets)
├── package.json                      # Dependencies and npm build scripts
├── next.config.ts                    # Next.js standalone and optimization configurations
├── tsconfig.json                     # Strict TypeScript compiler options
├── prisma/
│   ├── schema.prisma                 # Core Prisma schema (50+ models)
│   └── seed.ts                       # Database seeder with realistic GC-1 data
├── pgdata/                           # Embedded PostgreSQL 18 cluster data directory
├── public/                           # Static public assets, company logo, ISO watermarks
├── src/
│   ├── app/                          # Next.js App Router (114 routes)
│   │   ├── page.tsx                  # Executive Dashboard Home (Screen 1)
│   │   ├── globals.css               # Design system CSS tokens, color variables
│   │   ├── login/                    # Authentication & 1-Click Persona Switcher
│   │   ├── projects/                 # Projects Portfolio & 360° Command Center (Screen 2)
│   │   ├── procurement/              # Requisitions, RFQ Quotations, POs, Vendor Master
│   │   ├── materials/                # Warehouse Inventory, Deliveries, Bin Cards, Models 19-22
│   │   ├── equipment/                # Heavy Machinery, Deployments, Rental EPCs, Maintenance
│   │   ├── finance/                  # General Ledger, Payables, Receivables, Tax Desk
│   │   ├── hr/                       # Employee Master 360°, Payroll, Leave, Recruitment
│   │   ├── contracts/                # Subcontracts, Variation Orders, Bids, Claims, Disputes
│   │   ├── hse/                      # Health, Safety & Environment, Toolbox Meetings
│   │   ├── fleet/                    # Fleet Dispatch, Fuel Monitoring, Trip Tickets
│   │   ├── fixed-assets/             # Capitalization, Straight-Line Depreciation
│   │   ├── import-export/            # Letters of Credit (LC), Shipping Consignments
│   │   ├── general-service/          # Facilities, Security Rosters, Utility Invoices
│   │   ├── audit/                    # Technical & Financial Audits, OFAG Compliance
│   │   ├── settings/                 # Roles & RBAC Matrix, Tax Policies, Audit Trail
│   │   └── verify/                   # Public ISO QR Document Verification Portal
│   ├── components/
│   │   ├── common/                   # StatusBadge, EthiopianDatePicker, Modals, Breadcrumbs
│   │   ├── dashboard/                # Charts (Cost vs Budget Area, Donut, Expense Bars)
│   │   ├── layout/                   # Deep Navy Sidebar, Header, GlobalSearch, ThemeProvider
│   │   └── printable/                # Standardized A4 ISO Printable Certificate Templates
│   └── lib/
│       ├── auth.ts                   # NextAuth configuration and credentials provider
│       ├── db.ts                     # Prisma client singleton instance
│       ├── ethDate.ts                # Ethiopian Calendar (E.C.) converter algorithms
│       └── statutoryPayables.ts      # Tax formulas, withholding categories, MoREV rules
└── DOCUMENTATION.md                  # This file
```

---

## 3. Operational Domains & Modules

| Module | Route | Primary Responsibilities |
|---|---|---|
| **Executive Dashboard** | `/` | 4 KPI Cards, Cost vs Budget Chart, Status Donut, Expense Breakdown, Activities |
| **Project Command** | `/projects` | Master project portfolio, site progress, WBS milestones, site diaries |
| **Contracts & Subcontracts**| `/contracts` | Subcontract agreements, Variation Orders (VO), DAB disputes, retentions |
| **Procurement** | `/procurement/orders` | Requisitions, RFQ supplier quotes, Purchase Orders, 3-way matching |
| **Materials & Inventory** | `/materials/inventory` | Bin cards, GRN (M-19), SIV (M-20), STV (M-21), Daily Deliveries (OF-033) |
| **Equipment & Machinery** | `/equipment` | Heavy plant register, SMU tracking, preventive job cards, rental EPCs |
| **Finance & Ledger** | `/finance` | Balanced double-entry GL journals, trial balance, P&L, balance sheet |
| **Accounts Payable & Tax** | `/finance/payables` | Payment Vouchers (PV-01), MoREV Withholding Tax (WHT-01), 3-way matching |
| **Human Resources** | `/hr/directory` | Employee 360° profiles, service history, transfers, disciplinary records |
| **Statutory Payroll** | `/hr/payroll` | 7-bracket MoREV tax, 18% POEPA pension, electronic bank transfer advice |
| **Leave Management** | `/hr/leave` | Accrual formulas (Labour Proclamation 1156/2019), absence handovers |
| **Fleet & Transport** | `/fleet/dispatch` | Trip tickets, driver assignments, fuel consumption benchmarks |
| **Fixed Assets** | `/fixed-assets` | Asset capitalization, salvage values, straight-line depreciation schedules |
| **Occupational Health & Safety** | `/hse/incidents` | OSHA injury claims, safety incident logs, hospital network referrals |
| **Technical Audit** | `/audit` | Audit plans, subcontract payment inspection, corrective actions |
| **Document Vault** | `/documents` | Centralized metadata registry, classification, INSA retention compliance |
| **Document Verification** | `/verify` | Public QR code verification engine for all official ISO printouts |

---

## 4. Design System & Theme Specification

- **Primary Accent**: Royal Blue (`#2563EB`)
- **Status Tokens**:
  - `On Track` / `Completed` / `Approved` / `In Stock` / `Active`: Emerald (`#10B981`)
  - `At Risk` / `Pending` / `Low Stock` / `On Leave`: Amber (`#F59E0B`)
  - `Delayed` / `Out of Stock` / `Terminated` / `Overdue`: Coral Red (`#EF4444`)
  - `Audited` / `In Use`: Indigo / Blue
- **Sidebar**: Deep Navy (`#0F172A`) with high-contrast royal blue active navigation pills.
- **Theme**: Segmented interactive **Light / Dark** switch pill connected to `ThemeProvider`.

---

## 5. Running & Managing the Server

### Starting PostgreSQL
```bash
/usr/lib/postgresql/18/bin/postgres -D /home/ks/Documents/tnt-erp/pgdata -p 5433
```

### Building the Application
```bash
npm run build
cp -r .next/static .next/standalone/.next/
cp -r public .next/standalone/
```

### Launching the Production Server
```bash
HOSTNAME="0.0.0.0" PORT=3000 NEXTAUTH_URL="http://192.168.1.59:3000" node .next/standalone/server.js
```

### Accessing the ERP
- **Local Browser:** `http://localhost:3000`
- **Host / Network:** `http://192.168.1.59:3000`

---

## 6. Pre-Configured Test Personas (1-Click Login)

The login screen (`/login`) includes 8 pre-configured one-click persona cards:
1. **System Administrator** (`admin`): Full access & RBAC kernel settings
2. **Senior Project Manager** (`abebe`): Civil works, daily diary, progress reports
3. **Site Resident Engineer** (`tariku`): Quality inspections, site instructions, measurements
4. **Site Storekeeper** (`tigist`): Inventory, bin cards, Model 19-22 vouchers
5. **Senior Project Accountant** (`sara`): General Ledger, payment vouchers, withholding tax
6. **Commercial Director** (`ermias`): Subcontracts, interim IPCs, claims, disputes
7. **Finance Director / CFO** (`chala`): Executive approvals, trial balance, P&L
8. **Chief Internal Auditor** (`alazar`): Immutable audit logs, material disposal, compliance trails

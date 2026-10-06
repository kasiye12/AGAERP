/**
 * Enterprise RBAC Defaults & Segregation of Duties (SoD) Catalog
 * Aligned with SAP GRC / Oracle Risk Management / FIDIC Construction Controls
 */

export interface EnterpriseModuleMeta {
  key: string;
  name: string;
  shortCode: string;
  description: string;
  color: string;
}

export const ENTERPRISE_MODULES: EnterpriseModuleMeta[] = [
  {
    key: "FINANCE",
    name: "Finance & Treasury",
    shortCode: "FIN",
    description: "General Ledger, Cash Management, Tax Clearance, Payables & Financial Statements",
    color: "blue",
  },
  {
    key: "PROCUREMENT",
    name: "Procurement & Sourcing",
    shortCode: "PRC",
    description: "Vendor Catalog, Requisitions, RFQs, 3-Way Commercial Bids & Purchase Orders (LPO)",
    color: "emerald",
  },
  {
    key: "WAREHOUSE",
    name: "Supply Chain & Warehouse",
    shortCode: "SCM",
    description: "Inventory Balances, GRN Receipts, Store Issue Vouchers (SIV) & Inter-Site Transfers",
    color: "amber",
  },
  {
    key: "EQUIPMENT",
    name: "Heavy Equipment & Plant",
    shortCode: "EQP",
    description: "Machinery Fleet, Asset Master, Leases (ERA-01), EPC-01 Certs & Maintenance Cards",
    color: "orange",
  },
  {
    key: "FLEET",
    name: "Fleet Logistics & Transport",
    shortCode: "FLT",
    description: "Haulage Trucks, Dispatch Tickets, Driver Logs & Fuel Consumption Tracking",
    color: "cyan",
  },
  {
    key: "PROJECTS",
    name: "Project Delivery & Engineering",
    shortCode: "PMO",
    description: "Work Breakdown Structures, Daily Site Progress, CPM Milestones & QA/QC Test Records",
    color: "indigo",
  },
  {
    key: "CONTRACTS",
    name: "Contracts & Commercial",
    shortCode: "CON",
    description: "FIDIC Client Contracts, Variations, Subcontractors, IPC Certification & Retention",
    color: "violet",
  },
  {
    key: "HR",
    name: "Human Capital & Payroll",
    shortCode: "HRM",
    description: "Staff Roster, Employment Contracts, Leave Tracking, Monthly Wages & POEPA Pension",
    color: "rose",
  },
  {
    key: "AUDIT",
    name: "Internal Audit & Compliance",
    shortCode: "AUD",
    description: "Audit Missions, Non-Conformities, Corrective Action Verification & OFAG Oversight",
    color: "teal",
  },
  {
    key: "HSE",
    name: "Health, Safety & Facilities",
    shortCode: "HSE",
    description: "OSHA Incident Logs, Medical Reimbursements, Utility Invoices & Security Rosters",
    color: "red",
  },
  {
    key: "SYSTEM",
    name: "System Administration",
    shortCode: "SYS",
    description: "Security Governance, Role Matrices, Audit Logs & Enterprise Statutory Configuration",
    color: "slate",
  },
];

export interface CanonicalPermissionDef {
  name: string;
  code: string;
  module: string;
  action: "READ" | "WRITE" | "APPROVE" | "EXPORT" | "ADMIN";
  isSensitive: boolean;
  description: string;
}

export const CANONICAL_PERMISSIONS: CanonicalPermissionDef[] = [
  // --- FINANCE (FIN) ---
  {
    name: "FIN_VIEW_LEDGER",
    code: "AUTH-FIN-001",
    module: "FINANCE",
    action: "READ",
    isSensitive: false,
    description: "View Chart of Accounts, Trial Balance, and Account Balances",
  },
  {
    name: "FIN_POST_JOURNAL",
    code: "AUTH-FIN-002",
    module: "FINANCE",
    action: "WRITE",
    isSensitive: true,
    description: "Prepare and post balanced General Ledger Journal Vouchers (OF-003)",
  },
  {
    name: "FIN_APPROVE_JOURNAL",
    code: "AUTH-FIN-003",
    module: "FINANCE",
    action: "APPROVE",
    isSensitive: true,
    description: "Review and approve General Ledger Journal Vouchers",
  },
  {
    name: "FIN_VIEW_PAYABLES",
    code: "AUTH-FIN-004",
    module: "FINANCE",
    action: "READ",
    isSensitive: false,
    description: "Inquire into Accounts Payable ledger and supplier aging",
  },
  {
    name: "FIN_PROCESS_VOUCHER",
    code: "AUTH-FIN-005",
    module: "FINANCE",
    action: "WRITE",
    isSensitive: false,
    description: "Prepare Payment Vouchers (Model PV-01) from approved IPCs and POs",
  },
  {
    name: "FIN_AUTHORIZE_PAYMENT",
    code: "AUTH-FIN-006",
    module: "FINANCE",
    action: "APPROVE",
    isSensitive: true,
    description: "Authorize treasury fund disbursements and bank payment orders",
  },
  {
    name: "FIN_MANAGE_BUDGET",
    code: "AUTH-FIN-007",
    module: "FINANCE",
    action: "WRITE",
    isSensitive: true,
    description: "Create and revise project budget ceilings and fund allocations",
  },
  {
    name: "FIN_APPROVE_BUDGET",
    code: "AUTH-FIN-008",
    module: "FINANCE",
    action: "APPROVE",
    isSensitive: true,
    description: "Authorize budget headroom changes and inter-project transfers",
  },
  {
    name: "FIN_TAX_REMITTANCE",
    code: "AUTH-FIN-009",
    module: "FINANCE",
    action: "ADMIN",
    isSensitive: true,
    description: "Manage MoREV 3% WHT, 15% VAT, and Tax Clearance declarations",
  },
  {
    name: "FIN_VIEW_STATEMENTS",
    code: "AUTH-FIN-010",
    module: "FINANCE",
    action: "READ",
    isSensitive: false,
    description: "Access IFRS Financial Position, Income Statement & Cash Flows",
  },

  // --- PROCUREMENT (PRC) ---
  {
    name: "PRC_VIEW_VENDORS",
    code: "AUTH-PRC-001",
    module: "PROCUREMENT",
    action: "READ",
    isSensitive: false,
    description: "View approved vendor directory, TIN records, and performance ratings",
  },
  {
    name: "PRC_MANAGE_VENDORS",
    code: "AUTH-PRC-002",
    module: "PROCUREMENT",
    action: "WRITE",
    isSensitive: false,
    description: "Onboard, update, and manage supplier profiles and trade licenses",
  },
  {
    name: "PRC_CREATE_REQUISITION",
    code: "AUTH-PRC-003",
    module: "PROCUREMENT",
    action: "WRITE",
    isSensitive: false,
    description: "Submit purchase requisitions (PR) for site commodities",
  },
  {
    name: "PRC_APPROVE_REQUISITION",
    code: "AUTH-PRC-004",
    module: "PROCUREMENT",
    action: "APPROVE",
    isSensitive: false,
    description: "Authorize material purchase requisitions",
  },
  {
    name: "PRC_ISSUE_RFQ",
    code: "AUTH-PRC-005",
    module: "PROCUREMENT",
    action: "WRITE",
    isSensitive: false,
    description: "Issue RFQs and receive multi-vendor proforma quotation bids",
  },
  {
    name: "PRC_EVALUATE_BIDS",
    code: "AUTH-PRC-006",
    module: "PROCUREMENT",
    action: "APPROVE",
    isSensitive: true,
    description: "Prepare 3-Way commercial bid evaluation & quotation analysis",
  },
  {
    name: "PRC_CREATE_PO",
    code: "AUTH-PRC-007",
    module: "PROCUREMENT",
    action: "WRITE",
    isSensitive: false,
    description: "Draft Local Purchase Orders (LPO) with VAT & 3% WHT calculations",
  },
  {
    name: "PRC_APPROVE_PO",
    code: "AUTH-PRC-008",
    module: "PROCUREMENT",
    action: "APPROVE",
    isSensitive: true,
    description: "Formally approve and sign Local Purchase Orders (LPO)",
  },

  // --- SUPPLY CHAIN & WAREHOUSE (SCM) ---
  {
    name: "SCM_VIEW_INVENTORY",
    code: "AUTH-SCM-001",
    module: "WAREHOUSE",
    action: "READ",
    isSensitive: false,
    description: "Inquire into warehouse inventory balances and stock levels",
  },
  {
    name: "SCM_MANAGE_CATALOG",
    code: "AUTH-SCM-002",
    module: "WAREHOUSE",
    action: "WRITE",
    isSensitive: false,
    description: "Maintain master material SKU catalog and technical specifications",
  },
  {
    name: "SCM_RECEIVE_DELIVERY",
    code: "AUTH-SCM-003",
    module: "WAREHOUSE",
    action: "WRITE",
    isSensitive: false,
    description: "Record Daily Material Deliveries (OF-033) & Goods Receiving (GRN)",
  },
  {
    name: "SCM_ISSUE_STORE_VOUCHER",
    code: "AUTH-SCM-004",
    module: "WAREHOUSE",
    action: "WRITE",
    isSensitive: false,
    description: "Issue Store Issue (SIV) and Inter-Site Transfer (ISTV) vouchers",
  },
  {
    name: "SCM_APPROVE_DISPATCH",
    code: "AUTH-SCM-005",
    module: "WAREHOUSE",
    action: "APPROVE",
    isSensitive: true,
    description: "Authorize central store material dispatches and site transfers",
  },
  {
    name: "SCM_STOCK_VALUATION",
    code: "AUTH-SCM-006",
    module: "WAREHOUSE",
    action: "ADMIN",
    isSensitive: true,
    description: "Conduct physical stock counts and perpetual inventory adjustments",
  },

  // --- HEAVY EQUIPMENT (EQP) ---
  {
    name: "EQP_VIEW_MACHINERY",
    code: "AUTH-EQP-001",
    module: "EQUIPMENT",
    action: "READ",
    isSensitive: false,
    description: "Inquire into heavy machinery fleet status and SMU meter records",
  },
  {
    name: "EQP_MANAGE_ASSETS",
    code: "AUTH-EQP-002",
    module: "EQUIPMENT",
    action: "WRITE",
    isSensitive: false,
    description: "Register machinery assets, plate numbers, and chassis technical data",
  },
  {
    name: "EQP_DISPATCH_SITE",
    code: "AUTH-EQP-003",
    module: "EQUIPMENT",
    action: "WRITE",
    isSensitive: false,
    description: "Dispatch machinery to project sites and record transfer orders",
  },
  {
    name: "EQP_MANAGE_LEASES",
    code: "AUTH-EQP-004",
    module: "EQUIPMENT",
    action: "WRITE",
    isSensitive: false,
    description: "Formulate Equipment Rental Agreements (Model ERA-01)",
  },
  {
    name: "EQP_CERTIFY_PAYMENT",
    code: "AUTH-EQP-005",
    module: "EQUIPMENT",
    action: "APPROVE",
    isSensitive: true,
    description: "Issue Equipment Payment Certificates (Model EPC-01 / 3% WHT)",
  },
  {
    name: "EQP_WORKSHOP_MAINTENANCE",
    code: "AUTH-EQP-006",
    module: "EQUIPMENT",
    action: "WRITE",
    isSensitive: false,
    description: "Open job cards, log preventive maintenance and deduct spare parts",
  },

  // --- FLEET (FLT) ---
  {
    name: "FLT_VIEW_FLEET",
    code: "AUTH-FLT-001",
    module: "FLEET",
    action: "READ",
    isSensitive: false,
    description: "View commercial transport fleet vehicles, tippers, and drivers",
  },
  {
    name: "FLT_DISPATCH_TRIP",
    code: "AUTH-FLT-002",
    module: "FLEET",
    action: "APPROVE",
    isSensitive: false,
    description: "Authorize vehicle dispatch requests and Trip Tickets",
  },
  {
    name: "FLT_LOG_FUEL",
    code: "AUTH-FLT-003",
    module: "FLEET",
    action: "WRITE",
    isSensitive: false,
    description: "Record arrival logs, KM distances, fuel consumption, and burn rates",
  },

  // --- PROJECTS (PMO) ---
  {
    name: "PMO_VIEW_PROJECTS",
    code: "AUTH-PMO-001",
    module: "PROJECTS",
    action: "READ",
    isSensitive: false,
    description: "View project dashboards, budgets, schedules, and progress",
  },
  {
    name: "PMO_CREATE_PROJECT",
    code: "AUTH-PMO-002",
    module: "PROJECTS",
    action: "WRITE",
    isSensitive: true,
    description: "Create and initialize project charters, budgets, and milestones",
  },
  {
    name: "PMO_MANAGE_WBS",
    code: "AUTH-PMO-003",
    module: "PROJECTS",
    action: "WRITE",
    isSensitive: false,
    description: "Maintain Work Breakdown Structure (WBS) phases and critical tasks",
  },
  {
    name: "PMO_RECORD_PROGRESS",
    code: "AUTH-PMO-004",
    module: "PROJECTS",
    action: "WRITE",
    isSensitive: false,
    description: "Submit daily site progress logs and physical execution reports",
  },
  {
    name: "PMO_APPROVE_PROGRESS",
    code: "AUTH-PMO-005",
    module: "PROJECTS",
    action: "APPROVE",
    isSensitive: true,
    description: "Sign off on certified physical completion milestones",
  },
  {
    name: "PMO_QAQC_INSPECTION",
    code: "AUTH-PMO-006",
    module: "PROJECTS",
    action: "WRITE",
    isSensitive: false,
    description: "Record compressive strength and ASTM/EBCS material test results",
  },

  // --- CONTRACTS (CON) ---
  {
    name: "CON_VIEW_CONTRACTS",
    code: "AUTH-CON-001",
    module: "CONTRACTS",
    action: "READ",
    isSensitive: false,
    description: "Inquire into main client contracts, BOQs, and tenders",
  },
  {
    name: "CON_MANAGE_VARIATIONS",
    code: "AUTH-CON-002",
    module: "CONTRACTS",
    action: "WRITE",
    isSensitive: true,
    description: "Formulate variation orders, EOT claims, and rate revisions",
  },
  {
    name: "CON_MANAGE_SUBCONTRACTORS",
    code: "AUTH-CON-003",
    module: "CONTRACTS",
    action: "WRITE",
    isSensitive: false,
    description: "Onboard trade subcontractors, assign contract sums, rate QA",
  },
  {
    name: "CON_CERTIFY_SUBCONTRACT_IPC",
    code: "AUTH-CON-004",
    module: "CONTRACTS",
    action: "APPROVE",
    isSensitive: true,
    description: "Certify Subcontractor Interim Payment Certificates (Model IPC-01)",
  },
  {
    name: "CON_CLOSEOUT_PROJECT",
    code: "AUTH-CON-005",
    module: "CONTRACTS",
    action: "APPROVE",
    isSensitive: true,
    description: "Manage snag lists, taking-over certs, and 5% retention releases",
  },

  // --- HR & PAYROLL (HRM) ---
  {
    name: "HRM_VIEW_PERSONNEL",
    code: "AUTH-HRM-001",
    module: "HR",
    action: "READ",
    isSensitive: false,
    description: "View employee roster, designations, and academic credentials",
  },
  {
    name: "HRM_MANAGE_PERSONNEL",
    code: "AUTH-HRM-002",
    module: "HR",
    action: "WRITE",
    isSensitive: false,
    description: "Onboard staff, manage employment contracts, and track tenure",
  },
  {
    name: "HRM_MANAGE_LEAVE",
    code: "AUTH-HRM-003",
    module: "HR",
    action: "WRITE",
    isSensitive: false,
    description: "Record employee leave applications and roster duty handovers",
  },
  {
    name: "HRM_APPROVE_LEAVE",
    code: "AUTH-HRM-004",
    module: "HR",
    action: "APPROVE",
    isSensitive: false,
    description: "Authorize employee leave requests per Proclamation No. 1156",
  },
  {
    name: "HRM_CALCULATE_PAYROLL",
    code: "AUTH-HRM-005",
    module: "HR",
    action: "WRITE",
    isSensitive: true,
    description: "Prepare monthly payroll wages, overtime, and allowances",
  },
  {
    name: "HRM_APPROVE_PAYROLL",
    code: "AUTH-HRM-006",
    module: "HR",
    action: "APPROVE",
    isSensitive: true,
    description: "Formally authorize payroll and POEPA 18% pension filing",
  },

  // --- AUDIT (AUD) ---
  {
    name: "AUD_VIEW_AUDITS",
    code: "AUTH-AUD-001",
    module: "AUDIT",
    action: "READ",
    isSensitive: false,
    description: "View audit plans, inspection missions, and findings",
  },
  {
    name: "AUD_MANAGE_PLAN",
    code: "AUTH-AUD-002",
    module: "AUDIT",
    action: "WRITE",
    isSensitive: false,
    description: "Formulate annual technical audit missions and test scopes",
  },
  {
    name: "AUD_LOG_FINDING",
    code: "AUTH-AUD-003",
    module: "AUDIT",
    action: "WRITE",
    isSensitive: true,
    description: "Record non-conformities, risk severities, and corrective plans",
  },
  {
    name: "AUD_CLOSE_FINDING",
    code: "AUTH-AUD-004",
    module: "AUDIT",
    action: "APPROVE",
    isSensitive: true,
    description: "Verify corrective actions and clear audit observations",
  },

  // --- HSE (HSE) ---
  {
    name: "HSE_LOG_INCIDENT",
    code: "AUTH-HSE-001",
    module: "HSE",
    action: "WRITE",
    isSensitive: true,
    description: "Record occupational safety incidents and OSHA hazard reports",
  },
  {
    name: "HSE_ADJUDICATE_CLAIM",
    code: "AUTH-HSE-002",
    module: "HSE",
    action: "APPROVE",
    isSensitive: true,
    description: "Process employee medical expense reimbursement claims",
  },
  {
    name: "HSE_MANAGE_FACILITIES",
    code: "AUTH-HSE-003",
    module: "HSE",
    action: "WRITE",
    isSensitive: false,
    description: "Log municipal utility invoices and manage security shift rosters",
  },

  // --- SYSTEM (SYS) ---
  {
    name: "SYS_SECURITY_GOVERNANCE",
    code: "AUTH-SYS-001",
    module: "SYSTEM",
    action: "ADMIN",
    isSensitive: true,
    description: "Manage organizational roles, permissions, and security policies",
  },
  {
    name: "SYS_AUDIT_LOG_VIEW",
    code: "AUTH-SYS-002",
    module: "SYSTEM",
    action: "READ",
    isSensitive: false,
    description: "Inspect immutable system audit trails and user access events",
  },
  {
    name: "SYS_TAX_CONFIG",
    code: "AUTH-SYS-003",
    module: "SYSTEM",
    action: "ADMIN",
    isSensitive: true,
    description: "Configure company statutory parameters, VAT rates, and WHT rules",
  },
];

export interface CanonicalRoleDef {
  name: string;
  code: string;
  category: "SYSTEM" | "EXECUTIVE" | "MANAGEMENT" | "OPERATIONAL" | "COMPLIANCE";
  financialLimit: number | null;
  isProtected: boolean;
  description: string;
  permissions: string[];
}

export const CANONICAL_ROLES: CanonicalRoleDef[] = [
  {
    name: "System Administrator",
    code: "ROLE_SYS_ADMIN",
    category: "SYSTEM",
    financialLimit: null,
    isProtected: true,
    description:
      "Root security administrator with full uninhibited governance over all ERP modules, configuration schemas, and security controls.",
    permissions: CANONICAL_PERMISSIONS.map((p) => p.name),
  },
  {
    name: "Finance Director",
    code: "ROLE_FIN_DIR",
    category: "EXECUTIVE",
    financialLimit: null,
    isProtected: true,
    description:
      "Chief Financial Officer authorized for corporate treasury disbursement, budget allocation sign-offs, and general ledger equilibrium.",
    permissions: [
      "FIN_VIEW_LEDGER",
      "FIN_POST_JOURNAL",
      "FIN_APPROVE_JOURNAL",
      "FIN_VIEW_PAYABLES",
      "FIN_PROCESS_VOUCHER",
      "FIN_AUTHORIZE_PAYMENT",
      "FIN_MANAGE_BUDGET",
      "FIN_APPROVE_BUDGET",
      "FIN_TAX_REMITTANCE",
      "FIN_VIEW_STATEMENTS",
      "PRC_VIEW_VENDORS",
      "PRC_APPROVE_PO",
      "CON_VIEW_CONTRACTS",
      "CON_CERTIFY_SUBCONTRACT_IPC",
      "HRM_VIEW_PERSONNEL",
      "HRM_APPROVE_PAYROLL",
      "AUD_VIEW_AUDITS",
      "SYS_AUDIT_LOG_VIEW",
    ],
  },
  {
    name: "Project Manager",
    code: "ROLE_PMO_MGR",
    category: "MANAGEMENT",
    financialLimit: 5000000,
    isProtected: true,
    description:
      "Site project executive responsible for overall delivery, CPM schedule, site progress certification, and subcontractor administration.",
    permissions: [
      "PMO_VIEW_PROJECTS",
      "PMO_CREATE_PROJECT",
      "PMO_MANAGE_WBS",
      "PMO_RECORD_PROGRESS",
      "PMO_APPROVE_PROGRESS",
      "PMO_QAQC_INSPECTION",
      "CON_VIEW_CONTRACTS",
      "CON_MANAGE_VARIATIONS",
      "CON_MANAGE_SUBCONTRACTORS",
      "CON_CERTIFY_SUBCONTRACT_IPC",
      "CON_CLOSEOUT_PROJECT",
      "SCM_VIEW_INVENTORY",
      "SCM_RECEIVE_DELIVERY",
      "PRC_CREATE_REQUISITION",
      "EQP_VIEW_MACHINERY",
      "EQP_DISPATCH_SITE",
      "HRM_VIEW_PERSONNEL",
      "HRM_APPROVE_LEAVE",
      "HSE_LOG_INCIDENT",
    ],
  },
  {
    name: "Senior Accountant",
    code: "ROLE_FIN_ACC",
    category: "OPERATIONAL",
    financialLimit: 500000,
    isProtected: false,
    description:
      "Operational finance officer responsible for posting double-entry journals (OF-003), payables matching, and 3% WHT receipt processing.",
    permissions: [
      "FIN_VIEW_LEDGER",
      "FIN_POST_JOURNAL",
      "FIN_VIEW_PAYABLES",
      "FIN_PROCESS_VOUCHER",
      "FIN_TAX_REMITTANCE",
      "FIN_VIEW_STATEMENTS",
      "PRC_VIEW_VENDORS",
      "PRC_CREATE_PO",
      "CON_VIEW_CONTRACTS",
      "SYS_AUDIT_LOG_VIEW",
    ],
  },
  {
    name: "Procurement Manager",
    code: "ROLE_PRC_MGR",
    category: "MANAGEMENT",
    financialLimit: 2000000,
    isProtected: false,
    description:
      "Commercial sourcing head responsible for vendor prequalification, 3-way bid evaluations, and Local Purchase Order (LPO) execution.",
    permissions: [
      "PRC_VIEW_VENDORS",
      "PRC_MANAGE_VENDORS",
      "PRC_CREATE_REQUISITION",
      "PRC_APPROVE_REQUISITION",
      "PRC_ISSUE_RFQ",
      "PRC_EVALUATE_BIDS",
      "PRC_CREATE_PO",
      "PRC_APPROVE_PO",
      "SCM_VIEW_INVENTORY",
      "FIN_VIEW_PAYABLES",
    ],
  },
  {
    name: "Purchasing Officer",
    code: "ROLE_PRC_OFF",
    category: "OPERATIONAL",
    financialLimit: 50000,
    isProtected: false,
    description:
      "Operational buyer responsible for supplier liaison, proforma collection, and purchase order drafting.",
    permissions: [
      "PRC_VIEW_VENDORS",
      "PRC_CREATE_REQUISITION",
      "PRC_ISSUE_RFQ",
      "PRC_CREATE_PO",
      "SCM_VIEW_INVENTORY",
    ],
  },
  {
    name: "Materials & Warehouse Manager",
    code: "ROLE_SCM_MGR",
    category: "MANAGEMENT",
    financialLimit: 500000,
    isProtected: false,
    description:
      "Central depot inventory controller responsible for master SKU catalog, perpetual stock valuation, and inter-site transfer dispatches.",
    permissions: [
      "SCM_VIEW_INVENTORY",
      "SCM_MANAGE_CATALOG",
      "SCM_RECEIVE_DELIVERY",
      "SCM_ISSUE_STORE_VOUCHER",
      "SCM_APPROVE_DISPATCH",
      "SCM_STOCK_VALUATION",
      "PRC_CREATE_REQUISITION",
      "FLT_VIEW_FLEET",
    ],
  },
  {
    name: "Site Storekeeper",
    code: "ROLE_SCM_STR",
    category: "OPERATIONAL",
    financialLimit: 0,
    isProtected: false,
    description:
      "Site store custodian responsible for recording Daily Material Deliveries (OF-033 / GRN) and executing Store Issue Vouchers (SIV).",
    permissions: [
      "SCM_VIEW_INVENTORY",
      "SCM_RECEIVE_DELIVERY",
      "SCM_ISSUE_STORE_VOUCHER",
    ],
  },
  {
    name: "Plant & Equipment Director",
    code: "ROLE_EQP_DIR",
    category: "MANAGEMENT",
    financialLimit: 2000000,
    isProtected: false,
    description:
      "Executive plant manager supervising heavy machinery deployment, lease contracts (Model ERA-01), and payment certificates (EPC-01).",
    permissions: [
      "EQP_VIEW_MACHINERY",
      "EQP_MANAGE_ASSETS",
      "EQP_DISPATCH_SITE",
      "EQP_MANAGE_LEASES",
      "EQP_CERTIFY_PAYMENT",
      "EQP_WORKSHOP_MAINTENANCE",
      "FLT_VIEW_FLEET",
      "FIN_VIEW_PAYABLES",
    ],
  },
  {
    name: "Mechanical Workshop Foreman",
    code: "ROLE_EQP_WRK",
    category: "OPERATIONAL",
    financialLimit: 50000,
    isProtected: false,
    description:
      "Workshop head managing machinery diagnostics, maintenance job cards (OF-018 to OF-074), and spare parts consumption.",
    permissions: [
      "EQP_VIEW_MACHINERY",
      "EQP_WORKSHOP_MAINTENANCE",
      "SCM_VIEW_INVENTORY",
      "PRC_CREATE_REQUISITION",
    ],
  },
  {
    name: "Fleet Logistics Dispatcher",
    code: "ROLE_FLT_DSP",
    category: "OPERATIONAL",
    financialLimit: 0,
    isProtected: false,
    description:
      "Logistics coordinator responsible for haulage fleet dispatch, driver trip tickets, and fuel consumption monitoring.",
    permissions: ["FLT_VIEW_FLEET", "FLT_DISPATCH_TRIP", "FLT_LOG_FUEL"],
  },
  {
    name: "HR & Payroll Director",
    code: "ROLE_HRM_DIR",
    category: "MANAGEMENT",
    financialLimit: 1000000,
    isProtected: false,
    description:
      "Head of Human Resources administering employee master profiles, statutory payroll under Proc. 979, and POEPA 18% pension compliance.",
    permissions: [
      "HRM_VIEW_PERSONNEL",
      "HRM_MANAGE_PERSONNEL",
      "HRM_MANAGE_LEAVE",
      "HRM_APPROVE_LEAVE",
      "HRM_CALCULATE_PAYROLL",
      "HRM_APPROVE_PAYROLL",
      "HSE_LOG_INCIDENT",
      "HSE_ADJUDICATE_CLAIM",
    ],
  },
  {
    name: "Internal Auditor",
    code: "ROLE_AUD_INT",
    category: "COMPLIANCE",
    financialLimit: 0,
    isProtected: false,
    description:
      "Independent internal control officer evaluating 3-way matching, IPC compliance, store audits, and OFAG standards.",
    permissions: [
      "AUD_VIEW_AUDITS",
      "AUD_MANAGE_PLAN",
      "AUD_LOG_FINDING",
      "AUD_CLOSE_FINDING",
      "FIN_VIEW_LEDGER",
      "FIN_VIEW_PAYABLES",
      "FIN_VIEW_STATEMENTS",
      "PRC_VIEW_VENDORS",
      "SCM_VIEW_INVENTORY",
      "CON_VIEW_CONTRACTS",
      "SYS_AUDIT_LOG_VIEW",
    ],
  },
  {
    name: "Contracts & Commercial Manager",
    code: "ROLE_CON_MGR",
    category: "MANAGEMENT",
    financialLimit: 5000000,
    isProtected: false,
    description:
      "Commercial contract legal specialist overseeing FIDIC Red Book terms, tender bids, variation claims, and subcontractor certificates.",
    permissions: [
      "CON_VIEW_CONTRACTS",
      "CON_MANAGE_VARIATIONS",
      "CON_MANAGE_SUBCONTRACTORS",
      "CON_CERTIFY_SUBCONTRACT_IPC",
      "CON_CLOSEOUT_PROJECT",
      "PMO_VIEW_PROJECTS",
      "FIN_VIEW_PAYABLES",
    ],
  },
  {
    name: "Site Resident Engineer",
    code: "ROLE_ENG_RES",
    category: "OPERATIONAL",
    financialLimit: 200000,
    isProtected: false,
    description:
      "Civil resident engineer executing on-site BOQ quality inspections, ASTM tests, and physical progress logging.",
    permissions: [
      "PMO_VIEW_PROJECTS",
      "PMO_RECORD_PROGRESS",
      "PMO_QAQC_INSPECTION",
      "SCM_VIEW_INVENTORY",
      "PRC_CREATE_REQUISITION",
      "HSE_LOG_INCIDENT",
    ],
  },
];

export interface SoDRuleDef {
  id: string;
  code: string;
  title: string;
  riskLevel: "CRITICAL" | "HIGH" | "MEDIUM";
  permA: string;
  permB: string;
  description: string;
  rationale: string;
  remediation: string;
}

export const SOD_RULES: SoDRuleDef[] = [
  {
    id: "sod-1",
    code: "SOD-PRC-001",
    title: "PO Initiation vs PO Sign-off (Four-Eyes Principle)",
    riskLevel: "HIGH",
    permA: "PRC_CREATE_PO",
    permB: "PRC_APPROVE_PO",
    description: "Same user can draft and unilaterally approve Purchase Orders.",
    rationale:
      "Circumvents commercial scrutiny and enables unauthorized expenditure or fraudulent supplier collusion.",
    remediation:
      "Split duties so Purchasing Officers draft LPOs, while Procurement Managers or Directors approve.",
  },
  {
    id: "sod-2",
    code: "SOD-FIN-001",
    title: "General Ledger Journal vs Treasury Fund Payout",
    riskLevel: "CRITICAL",
    permA: "FIN_POST_JOURNAL",
    permB: "FIN_AUTHORIZE_PAYMENT",
    description: "Same user can formulate ledger accounting entries and release bank disbursements.",
    rationale:
      "A rogue operator could fabricate debit vouchers and disburse cash without secondary verification.",
    remediation:
      "Accountant posts journals; Finance Director or General Manager authorizes bank payment orders.",
  },
  {
    id: "sod-3",
    code: "SOD-SCM-001",
    title: "Physical Store Custody vs Internal Audit Findings",
    riskLevel: "MEDIUM",
    permA: "SCM_ISSUE_STORE_VOUCHER",
    permB: "AUD_LOG_FINDING",
    description: "Storekeeper holds physical stock custody and also files official audit observations.",
    rationale:
      "Conflict of interest allows physical shortages or shrinkage to be masked during inspections.",
    remediation:
      "Restrict storekeepers to warehouse operations; assign audit logging exclusively to Internal Audit.",
  },
  {
    id: "sod-4",
    code: "SOD-HRM-001",
    title: "Payroll Calculation vs Treasury Disbursement",
    riskLevel: "CRITICAL",
    permA: "HRM_CALCULATE_PAYROLL",
    permB: "FIN_AUTHORIZE_PAYMENT",
    description: "HR payroll preparer can authorize bank payout disbursements directly.",
    rationale:
      "Ghost worker wage computations could be disbursed into unauthorized accounts without finance oversight.",
    remediation:
      "HR prepares and submits payroll register; Finance authorizes the bank remittance.",
  },
  {
    id: "sod-5",
    code: "SOD-CON-001",
    title: "Subcontractor IPC Certification vs Treasury Payout",
    riskLevel: "HIGH",
    permA: "CON_CERTIFY_SUBCONTRACT_IPC",
    permB: "FIN_AUTHORIZE_PAYMENT",
    description: "Civil engineer measuring physical works can disburse bank payments to subcontractors.",
    rationale:
      "Permits inflated progress certifications to be paid out without finance ledger verification and tax clearance.",
    remediation:
      "Contracts/Project Manager certifies IPC; Finance processes 3% WHT, 5% retention, and authorizes payment.",
  },
  {
    id: "sod-6",
    code: "SOD-EQP-001",
    title: "Equipment Payment Certification vs Treasury Payout",
    riskLevel: "HIGH",
    permA: "EQP_CERTIFY_PAYMENT",
    permB: "FIN_AUTHORIZE_PAYMENT",
    description: "Machinery supervisor measuring SMU rental hours can authorize cash payout.",
    rationale:
      "Enables forged equipment rental hours to be liquidated without Treasury verification.",
    remediation:
      "Plant Director signs EPC-01 certificate; Finance verifies logbooks and releases funds.",
  },
];

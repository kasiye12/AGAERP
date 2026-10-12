import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function seedEnterpriseRBAC() {
  console.log("🚀 Starting Enterprise RBAC & Security Matrix Seed...");

  // 1. Definition of Granular Permissions across all 11 Functional Modules
  const permissionsData = [
    // --- 1. FINANCE & GENERAL LEDGER (FIN) ---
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

    // --- 2. PROCUREMENT & SOURCING (PRC) ---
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

    // --- 3. SUPPLY CHAIN & WAREHOUSE (SCM) ---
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

    // --- 4. HEAVY EQUIPMENT & MACHINERY (EQP) ---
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

    // --- 5. FLEET LOGISTICS & TRANSPORT (FLT) ---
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

    // --- 6. PROJECT MANAGEMENT & SITE ENGINEERING (PMO) ---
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
    {
      name: "PMO_ASSIGN_PROJECT",
      code: "AUTH-PMO-007",
      module: "PROJECTS",
      action: "WRITE",
      isSensitive: false,
      description: "Assign or reassign project managers, site engineers, and responsible personnel to projects",
    },

    // --- 7. COMMERCIAL CONTRACTS & SUBCONTRACTS (CON) ---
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

    // --- 8. HUMAN CAPITAL & STATUTORY PAYROLL (HR) ---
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

    // --- 9. INTERNAL AUDIT & QUALITY CONTROL (AUD) ---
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

    // --- 10. HEALTH, SAFETY & FACILITIES (HSE) ---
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

    // --- 11. SYSTEM ADMINISTRATION & GOVERNANCE (SYS) ---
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

  // Map legacy permission names to new format
  const legacyToNewMap: Record<string, string> = {
    CREATE_PROJECT: "PMO_CREATE_PROJECT",
    APPROVE_BUDGET: "FIN_APPROVE_BUDGET",
    DISPATCH_VEHICLE: "FLT_DISPATCH_TRIP",
    MANAGE_EMPLOYEES: "HRM_MANAGE_PERSONNEL",
    APPROVE_LEAVE: "HRM_APPROVE_LEAVE",
    ISSUE_MATERIALS: "SCM_ISSUE_STORE_VOUCHER",
    MAINTENANCE_LOG: "EQP_WORKSHOP_MAINTENANCE",
    CREATE_PO: "PRC_CREATE_PO",
    SYSTEM_SETTINGS: "SYS_SECURITY_GOVERNANCE",
  };

  // Upsert all permissions
  const permissionMap = new Map<string, string>(); // name -> id

  for (const p of permissionsData) {
    const perm = await prisma.permission.upsert({
      where: { name: p.name },
      update: {
        code: p.code,
        module: p.module,
        action: p.action,
        isSensitive: p.isSensitive,
        description: p.description,
      },
      create: {
        name: p.name,
        code: p.code,
        module: p.module,
        action: p.action,
        isSensitive: p.isSensitive,
        description: p.description,
      },
    });
    permissionMap.set(p.name, perm.id);
  }

  // Also retain legacy names as aliases if needed, or point them
  for (const [legacy, modern] of Object.entries(legacyToNewMap)) {
    const modernId = permissionMap.get(modern);
    if (modernId) {
      permissionMap.set(legacy, modernId);
    }
  }

  console.log(`✅ Seeded ${permissionsData.length} granular enterprise permissions.`);

  // 2. Definition of Enterprise Standard Roles
  const rolesData = [
    {
      name: "System Administrator",
      code: "ROLE_SYS_ADMIN",
      category: "SYSTEM",
      financialLimit: null, // Unlimited
      isProtected: true,
      description:
        "Root security administrator with full uninhibited governance over all ERP modules, configuration schemas, and security controls.",
      permissions: permissionsData.map((p) => p.name),
    },
    {
      name: "Finance Director",
      code: "ROLE_FIN_DIR",
      category: "EXECUTIVE",
      financialLimit: null, // Unlimited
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
      financialLimit: 5000000, // 5M ETB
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
        "PMO_ASSIGN_PROJECT",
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
      financialLimit: 500000, // 500k ETB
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
      financialLimit: 2000000, // 2M ETB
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
      financialLimit: 50000, // 50k ETB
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
      financialLimit: 500000, // 500k ETB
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
      financialLimit: 2000000, // 2M ETB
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
      financialLimit: 1000000, // 1M ETB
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

  for (const roleDef of rolesData) {
    // Map permissions
    const permissionConnect = roleDef.permissions
      .map((pName) => {
        const id = permissionMap.get(pName);
        return id ? { id } : null;
      })
      .filter((p): p is { id: string } => p !== null);

    // Check if role exists by name or code
    let existing = await prisma.role.findFirst({
      where: {
        OR: [{ name: roleDef.name }, { code: roleDef.code }],
      },
    });

    // Also check for legacy names: "Admin" -> "System Administrator", "Finance" -> "Finance Director"
    if (!existing && roleDef.name === "System Administrator") {
      existing = await prisma.role.findFirst({ where: { name: "Admin" } });
    }
    if (!existing && roleDef.name === "Finance Director") {
      existing = await prisma.role.findFirst({ where: { name: "Finance" } });
    }

    if (existing) {
      await prisma.role.update({
        where: { id: existing.id },
        data: {
          name: roleDef.name,
          code: roleDef.code,
          category: roleDef.category,
          financialLimit: roleDef.financialLimit,
          isProtected: roleDef.isProtected,
          description: roleDef.description,
          permissions: {
            set: permissionConnect,
          },
        },
      });
      console.log(`Updated enterprise role: ${roleDef.name} (${permissionConnect.length} perms)`);
    } else {
      await prisma.role.create({
        data: {
          name: roleDef.name,
          code: roleDef.code,
          category: roleDef.category,
          financialLimit: roleDef.financialLimit,
          isProtected: roleDef.isProtected,
          description: roleDef.description,
          permissions: {
            connect: permissionConnect,
          },
        },
      });
      console.log(`Created enterprise role: ${roleDef.name} (${permissionConnect.length} perms)`);
    }
  }

  // Ensure Admin user has System Administrator role
  const sysAdminRole = await prisma.role.findFirst({
    where: { OR: [{ code: "ROLE_SYS_ADMIN" }, { name: "System Administrator" }] },
  });
  if (sysAdminRole) {
    await prisma.user.updateMany({
      where: { username: "admin" },
      data: { roleId: sysAdminRole.id },
    });
  }

  // Ensure ProjectManager user has Project Manager role
  const pmRole = await prisma.role.findFirst({
    where: { OR: [{ code: "ROLE_PMO_MGR" }, { name: "Project Manager" }] },
  });
  if (pmRole) {
    await prisma.user.updateMany({
      where: { username: "abebe" },
      data: { roleId: pmRole.id },
    });
  }

  console.log("🎉 Enterprise RBAC & Security Matrix Seed Completed Successfully!");
}

if (require.main === module) {
  seedEnterpriseRBAC()
    .catch((e) => {
      console.error("RBAC seed error:", e);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}

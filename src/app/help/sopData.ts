export interface SopArticle {
  id: string;
  code: string;
  domain: "PROJECTS" | "PROCUREMENT" | "SUBCONTRACTS" | "HR_PAYROLL" | "EQUIPMENT" | "AUDIT_SECURITY";
  title: string;
  summary: string;
  proclamation: string;
  steps: {
    stepNumber: number;
    title: string;
    description: string;
    actionLink?: string;
    actionLabel?: string;
  }[];
  regulatoryNotes: string[];
}

export interface FaqItem {
  id: string;
  domain: string;
  question: string;
  answer: string;
  reference?: string;
}

export const SOP_ARTICLES: SopArticle[] = [
  {
    id: "sop-civil-001",
    code: "SOP-CIV-001",
    domain: "PROJECTS",
    title: "Daily Site Progress & Compressive Strength Testing Protocol",
    summary:
      "Standard procedure for recording daily physical progress, logging activities done, and recording ASTM C39 / EBCS compressive cube crush tests.",
    proclamation: "EBCS 2:1995 & ERA Standard Technical Specifications Div 6000",
    steps: [
      {
        stepNumber: 1,
        title: "Access Active Project Phase",
        description:
          "Navigate to the Projects directory, select the active contract (e.g., Modjo-Batu Highway), and open the Work Breakdown Structure (WBS) phases tab.",
        actionLink: "/projects",
        actionLabel: "Open Projects Directory",
      },
      {
        stepNumber: 2,
        title: "Submit Daily Progress Log",
        description:
          "Click 'Log Daily Site Progress', input the date, percentage completion increment, and itemized structural activities (e.g., rebar tying, formwork assembly).",
        actionLink: "/projects",
        actionLabel: "Log Progress",
      },
      {
        stepNumber: 3,
        title: "Record QA/QC Concrete Cube Crush Test",
        description:
          "Under the QA/QC tab, record the 7-day or 28-day cylinder/cube compressive strength in MPa. Ensure results meet specified grade (e.g. C-25 or C-30).",
      },
      {
        stepNumber: 4,
        title: "Resident Engineer Endorsement",
        description:
          "Attach the certified lab technician sign-off slip to lock the inspection record into the tamper-evident document vault.",
      },
    ],
    regulatoryNotes: [
      "Minimum 3 sample cubes required for every 50 m³ of structural concrete pour.",
      "7-day strength must achieve at least 70% of characteristic 28-day design strength.",
    ],
  },
  {
    id: "sop-proc-002",
    code: "SOP-PROC-002",
    domain: "PROCUREMENT",
    title: "Purchase Requisitions, Three-Way Matching & Store Receiving (SRV)",
    summary:
      "End-to-end procurement lifecycle from site material requisition to supplier purchase order and physical warehouse goods receipt.",
    proclamation: "Public Procurement Directive No. 433/2021 & Commercial Code Art. 72",
    steps: [
      {
        stepNumber: 1,
        title: "Site Material Requisition (MR)",
        description:
          "Site foreman or engineer submits a Material Request specifying required quantity, purpose lot, and target warehouse depot.",
        actionLink: "/materials/requests/new",
        actionLabel: "Create Requisition",
      },
      {
        stepNumber: 2,
        title: "Project Manager Approval",
        description:
          "Project Manager verifies the requested commodity against approved Bill of Quantities (BOQ) limits and signs off via the Approvals Inbox.",
        actionLink: "/approvals",
        actionLabel: "Approvals Inbox",
      },
      {
        stepNumber: 3,
        title: "PO Issuance to Prequalified Supplier",
        description:
          "Procurement department generates an official Purchase Order (PO) to an approved vendor (e.g. Mugher Cement, Derba MIDROC).",
        actionLink: "/procurement/orders",
        actionLabel: "View Purchase Orders",
      },
      {
        stepNumber: 4,
        title: "Store Receiving Voucher (SRV) Issuance",
        description:
          "Upon physical truck arrival at depot, warehouse storekeeper verifies weighbridge ticket and issues an official SRV, automatically updating physical stock on hand.",
        actionLink: "/materials",
        actionLabel: "Open Materials Catalog",
      },
    ],
    regulatoryNotes: [
      "Three-way match required between Purchase Order, Delivery Note, and Supplier Invoice before payment disbursement.",
      "Materials must carry valid ESA Quality Certificates (ES EN 197-1 for cement, ES 28 for rebar).",
    ],
  },
  {
    id: "sop-ipc-003",
    code: "SOP-SUBCONTRACTS",
    domain: "SUBCONTRACTS",
    title: "ISO Standard Subcontractor Payment Certificate (IPC-009) Issuance",
    summary:
      "Standard procedure for executing interim payment certificates with tri-party reconciliation, 2% MoREV withholding tax, and 5% retention deductions.",
    proclamation: "Ministry of Revenue WHT Directive & FIDIC Red Book Subcontract Clause 14",
    steps: [
      {
        stepNumber: 1,
        title: "Physical Measurement Verification",
        description:
          "Site Resident Engineer and Subcontractor representative jointly measure completed earthworks, masonry, or asphalt quantities on site.",
        actionLink: "/contracts",
        actionLabel: "Open Contracts",
      },
      {
        stepNumber: 2,
        title: "Deduct Consumed Site Materials (SIV/MDV)",
        description:
          "Retrieve verified Store Issue Vouchers (SIV) for cement, rebar, or fuel supplied by the Main Contractor to the subcontractor to deduct as material advances.",
        actionLink: "/materials/inventory",
        actionLabel: "Check Material Deductions",
      },
      {
        stepNumber: 3,
        title: "Draft Payment Certificate",
        description:
          "Draft the certificate applying automated statutory deductions: 2% MoREV Withholding Tax (WHT) and 5% Defect Liability Retention.",
      },
      {
        stepNumber: 4,
        title: "Executive Sign-Off & GL Disbursement",
        description:
          "Project Manager, Chief Accountant, and General Manager execute digital sign-offs. Upon disbursement, balanced GL journal vouchers post automatically.",
        actionLink: "/finance/ledger",
        actionLabel: "View General Ledger",
      },
    ],
    regulatoryNotes: [
      "5% retention sum is held until final issuance of the Performance Certificate following the 365-day Defects Notification Period.",
      "Withholding tax receipts must be submitted to the Ministry of Revenue within 30 days of payment.",
    ],
  },
  {
    id: "sop-pay-004",
    code: "SOP-PAY-004",
    domain: "HR_PAYROLL",
    title: "Statutory Monthly Payroll, 7-Bracket Income Tax & POEPA Pension Remittance",
    summary:
      "Standard procedure for generating monthly payroll, calculating statutory employment income tax, withholding pension funds, and generating bank payment orders.",
    proclamation: "Income Tax Proclamation No. 979/2016 & Private Org. Pension Proclamation No. 1268/2022",
    steps: [
      {
        stepNumber: 1,
        title: "Verify Timesheets & Absence Days",
        description:
          "Review approved leave applications, site duty handovers, and biometric scanner logs to establish payable attendance days.",
        actionLink: "/hr/leave",
        actionLabel: "Review Leave Records",
      },
      {
        stepNumber: 2,
        title: "Batch Generate Monthly Payroll",
        description:
          "Initiate payroll computation. The engine computes statutory deductions: 7-bracket Income Tax (0% to 35%), 7% Employee Pension, and 11% Employer Pension.",
        actionLink: "/hr/payroll",
        actionLabel: "Open Payroll Engine",
      },
      {
        stepNumber: 3,
        title: "Export Electronic Bank Advice",
        description:
          "Download the Commercial Bank of Ethiopia (CBE), Awash, or Dashen Bank payroll advice spreadsheet for host-to-host direct deposit processing.",
      },
      {
        stepNumber: 4,
        title: "Post Balanced Double-Entry Journal",
        description:
          "Finalize the payroll batch to disburse funds. Balanced double-entry GL journals post automatically across Salaries Expense, Tax Payable, and Bank accounts.",
        actionLink: "/finance/ledger",
        actionLabel: "Inspect Journal Entries",
      },
    ],
    regulatoryNotes: [
      "Monthly non-taxable transport allowance exemption threshold is 2,200 ETB per Ministry of Finance directives.",
      "Total statutory POEPA pension remittance is 18% of basic salary (7% employee + 11% employer).",
    ],
  },
  {
    id: "sop-eq-005",
    code: "SOP-EQ-005",
    domain: "EQUIPMENT",
    title: "Heavy Machinery Site Dispatch, Low-Bed Permits & 250h Preventive Maintenance",
    summary:
      "Operational protocol for dispatching excavators, bulldozers, and wheel loaders, tracking hour meters (SMU), and executing scheduled servicing.",
    proclamation: "ERA Heavy Haulage Transport Standards & MoUI Machinery Inspection Directives",
    steps: [
      {
        stepNumber: 1,
        title: "Check Depot Machinery Availability",
        description:
          "Inspect available machinery in the central yard or site staging depots. Verify current operational status, plate number, and insurance coverage.",
        actionLink: "/equipment",
        actionLabel: "View Equipment Directory",
      },
      {
        stepNumber: 2,
        title: "Execute Site Dispatch Order",
        description:
          "Issue dispatch order linking the equipment to the recipient project site. Record starting service meter unit (SMU) and assigned certified operator.",
        actionLink: "/equipment/deployment",
        actionLabel: "Fleet Deployment Desk",
      },
      {
        stepNumber: 3,
        title: "Log Daily Operating SMU Cards",
        description:
          "Site equipment supervisor enters daily operating hours, idling hours, and liters of diesel consumed to track asset productivity.",
      },
      {
        stepNumber: 4,
        title: "Schedule PM Servicing Job Card",
        description:
          "At each 250h, 500h, or 1000h milestone, open a workshop Job Card to replace engine oil, fuel filters, and hydraulic filters directly from store stock.",
        actionLink: "/equipment/maintenance",
        actionLabel: "Job Card Workshop",
      },
    ],
    regulatoryNotes: [
      "Tracked machinery (excavators/bulldozers) must never travel on public paved roads under their own power; low-bed trailers required.",
      "Machinery exceeding 3.0 meters transport width requires an official regional traffic police escort permit.",
    ],
  },
  {
    id: "sop-aud-006",
    code: "SOP-AUD-006",
    domain: "AUDIT_SECURITY",
    title: "Tamper-Evident System Audit Trail & Statutory Electronic Record Retention",
    summary:
      "Protocol for inspecting data modification deltas, validating cryptographic SHA-256 seals, and adhering to INSA & Commercial Code Art. 72 compliance.",
    proclamation: "Commercial Code Art. 72 & Electronic Signature Proclamation No. 1072/2018",
    steps: [
      {
        stepNumber: 1,
        title: "Access System Security Ledger",
        description:
          "Open the System Audit Trail Explorer in the Settings module to inspect real-time transaction streams across all business entities.",
        actionLink: "/settings/audit-logs",
        actionLabel: "Open Audit Trail",
      },
      {
        stepNumber: 2,
        title: "Filter by Entity & Action",
        description:
          "Filter records by entity (e.g. PaymentCertificate, PurchaseOrder, PayrollRecord) and mutation action (CREATE, UPDATE, DELETE).",
      },
      {
        stepNumber: 3,
        title: "Inspect Payload Delta & User Attribution",
        description:
          "Click 'Inspect' on any log entry to review the exact state changes before and after the modification, user ID, and millisecond timestamp.",
      },
      {
        stepNumber: 4,
        title: "Export for OFAG / External Auditors",
        description:
          "Generate tamper-evident CSV logs formatted to Federal Auditor General (OFAG) and Ethiopian tax authority evidentiary standards.",
      },
    ],
    regulatoryNotes: [
      "Commercial Code Art. 72 mandates an immutable 10-year statutory retention schedule for all electronic accounting and business vouchers.",
      "Electronic signatures and audit log entries carry prima facie evidentiary weight in Ethiopian courts under Proclamation No. 1072/2018.",
    ],
  },
];

export const FREQUENT_QUESTIONS: FaqItem[] = [
  {
    id: "faq-1",
    domain: "HR & Payroll",
    question: "How is annual vacation leave accrual calculated for employees?",
    answer:
      "Under Ethiopian Labour Proclamation No. 1156/2019 Art. 77, an employee is entitled to sixteen (16) working days of paid annual leave for the first year of continuous service, plus one (1) additional working day for every additional two (2) years of service.",
    reference: "Labour Proclamation No. 1156/2019 Art. 77-79",
  },
  {
    id: "faq-2",
    domain: "Finance & Taxation",
    question: "What are the statutory withholding tax (WHT) rates on subcontract payments?",
    answer:
      "A 3% Withholding Tax (WHT) is legally deducted from all payments made to resident Ethiopian subcontractors and suppliers with payments exceeding 10,000 ETB per invoice, remitted directly to the Ministry of Revenue (MoREV).",
    reference: "Income Tax Proclamation No. 979/2016",
  },
  {
    id: "faq-3",
    domain: "Procurement & Materials",
    question: "What Ethiopian Standards apply to structural cement and rebar?",
    answer:
      "Structural cement must comply with ES EN 197-1 (CEM I 42.5R for high early strength, or CEM II/B-P 32.5N for general RCC). High-yield ribbed reinforcement bars must conform to ES 28 (Grade 60 with minimum yield strength of 420 MPa).",
    reference: "Ethiopian Standards Agency (ESA) Quality Directives",
  },
  {
    id: "faq-4",
    domain: "Heavy Fleet & Equipment",
    question: "How do I transfer equipment between active project sites?",
    answer:
      "Open the Fleet Deployment engine at /equipment/deployment, select 'Site-to-Site Transfer', choose the machine currently active on site, select the destination project, and record the starting SMU and low-bed haulage details.",
    reference: "ERA Heavy Haulage Transport Standards",
  },
  {
    id: "faq-5",
    domain: "Developers & API",
    question: "How do external applications authenticate with the AGA ERP REST API?",
    answer:
      "External systems (e.g. biometric timeclocks, bank host-to-host interfaces) authenticate by including a Bearer token in the HTTP Authorization header (e.g., 'Authorization: Bearer aga_sec_...'). Tokens are managed under /developers/api.",
    reference: "Electronic Signature Proclamation No. 1072/2018",
  },
  {
    id: "faq-6",
    domain: "Security & Audit",
    question: "Can audit log records be modified or deleted by system administrators?",
    answer:
      "No. AGA ERP enforces an append-only audit architecture in PostgreSQL. AuditLog entries can only be created by system transactions and cannot be updated or purged, satisfying Commercial Code Art. 72 and INSA security compliance.",
    reference: "Commercial Code Art. 72 & INSA Security Directives",
  },
];

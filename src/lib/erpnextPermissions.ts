/**
 * ERPNext-Style Role Permissions Manager, User Data Scopes, Role Profiles
 * & Advanced Workflow States / Safe Condition Evaluator
 */

export const ERPNEXT_PERMISSION_FLAGS = [
  { key: "canSelect", label: "Select", short: "SEL", group: "Core", desc: "Allowed to pick record in link/dropdown fields" },
  { key: "canRead", label: "Read", short: "READ", group: "Core", desc: "View documents & list views" },
  { key: "canWrite", label: "Write", short: "WRIT", group: "Core", desc: "Edit existing draft or permitted fields" },
  { key: "canCreate", label: "Create", short: "CREA", group: "Core", desc: "Create new documents" },
  { key: "canDelete", label: "Delete", short: "DEL", group: "Core", desc: "Delete draft/unlocked records" },
  { key: "canSubmit", label: "Submit", short: "SUB", group: "Lifecycle", desc: "Transition DocStatus 0 (Draft) -> 1 (Submitted)" },
  { key: "canCancel", label: "Cancel", short: "CANC", group: "Lifecycle", desc: "Transition DocStatus 1 (Submitted) -> 2 (Cancelled)" },
  { key: "canAmend", label: "Amend", short: "AMND", group: "Lifecycle", desc: "Clone a cancelled document as a new revision" },
  { key: "canApprove", label: "Approve", short: "APPR", group: "Lifecycle", desc: "Sign off workflow approval steps" },
  { key: "canReport", label: "Report", short: "RPT", group: "Output", desc: "Run analytical reports & summaries" },
  { key: "canExport", label: "Export", short: "EXP", group: "Output", desc: "Export records to Excel / CSV / PDF" },
  { key: "canImport", label: "Import", short: "IMP", group: "Output", desc: "Bulk import records from Excel / CSV" },
  { key: "canPrint", label: "Print", short: "PRNT", group: "Output", desc: "Print official ISO / MoF forms" },
  { key: "canEmail", label: "Email", short: "MAIL", group: "Output", desc: "Email document PDFs externally" },
  { key: "canShare", label: "Share", short: "SHR", group: "Scope", desc: "Share document access with other users" },
  { key: "ifOwner", label: "If Owner", short: "OWN", group: "Scope", desc: "Restrict rule strictly to documents created by user" },
] as const;

export type ErpNextPermFlagKey = (typeof ERPNEXT_PERMISSION_FLAGS)[number]["key"];

export interface ErpDocTypeMeta {
  docType: string;
  label: string;
  amharic: string;
  module: string;
  isSubmittable: boolean;
  sensitiveLevel1?: string;
  executiveLevel2?: string;
}

export const ERP_DOCTYPES: ErpDocTypeMeta[] = [
  // FINANCE
  { docType: "PaymentVoucher", label: "Payment Voucher (PV)", amharic: "የክፍያ ማዘዣ", module: "FINANCE", isSubmittable: true, sensitiveLevel1: "Bank Account & Net Payable", executiveLevel2: "GL Posting Override" },
  { docType: "BankCheck", label: "Bank Check & Print", amharic: "የባንክ ቼክ", module: "FINANCE", isSubmittable: true, sensitiveLevel1: "Cheque Leaf & Reprint Auth", executiveLevel2: "Authorized Signatory" },
  { docType: "JournalEntry", label: "Journal Entry (JV)", amharic: "የሂሳብ መዝገብ", module: "FINANCE", isSubmittable: true, sensitiveLevel1: "Account Codes & Period Override" },
  { docType: "NonInventoryPayment", label: "Non-Inventory Payment", amharic: "ከዕቃ ውጭ ክፍያ", module: "FINANCE", isSubmittable: true, sensitiveLevel1: "WHT & Payee TIN" },
  { docType: "Budget", label: "Project Budget", amharic: "የፕሮጀክት በጀት", module: "FINANCE", isSubmittable: true, sensitiveLevel1: "Ceiling Revisions" },
  { docType: "FiscalPeriod", label: "Fiscal Period Close", amharic: "የሂሳብ ዘመን መዝጊያ", module: "FINANCE", isSubmittable: true, sensitiveLevel1: "Reopen Locked Period" },

  // PROCUREMENT
  { docType: "PurchaseRequisition", label: "Purchase Requisition (PR)", amharic: "የግዢ መጠየቂያ", module: "PROCUREMENT", isSubmittable: true, sensitiveLevel1: "Estimated Budget" },
  { docType: "Quotation", label: "Quotation / RFQ", amharic: "የዋጋ ማወዳደሪያ", module: "PROCUREMENT", isSubmittable: true, sensitiveLevel1: "Vendor Evaluation Score" },
  { docType: "PurchaseOrder", label: "Purchase Order (PO)", amharic: "የግዢ ትዕዛዝ", module: "PROCUREMENT", isSubmittable: true, sensitiveLevel1: "Unit Prices & Discounts", executiveLevel2: "Above DoA Ceiling" },
  { docType: "Supplier", label: "Approved Vendor", amharic: "አቅራቢ ድርጅት", module: "PROCUREMENT", isSubmittable: false, sensitiveLevel1: "Bank & TIN Details" },

  // WAREHOUSE / INVENTORY
  { docType: "MaterialRequest", label: "Material Request (MR/OF-008)", amharic: "የእቃ መጠየቂያ", module: "WAREHOUSE", isSubmittable: true, sensitiveLevel1: "Cost Allocation" },
  { docType: "InventoryTransaction", label: "Store Voucher (M-19 to M-23)", amharic: "የግምጃ ቤት ቫውቸር", module: "WAREHOUSE", isSubmittable: true, sensitiveLevel1: "Moving Avg Unit Cost" },
  { docType: "MaterialItem", label: "Item Master & Category", amharic: "የእቃዎች መዝገብ", module: "WAREHOUSE", isSubmittable: false, sensitiveLevel1: "Valuation Rate" },
  { docType: "DisposalRecord", label: "Disposal Board (MD-01)", amharic: "የማስወገጃ ሰነድ", module: "WAREHOUSE", isSubmittable: true, sensitiveLevel1: "Reserve Auction Price" },

  // CONTRACTS & COMMERCIAL
  { docType: "PaymentCertificate", label: "Subcontractor IPC", amharic: "የንዑስ ተቋራጭ ክፍያ", module: "CONTRACTS", isSubmittable: true, sensitiveLevel1: "Retention & Advance Recovery", executiveLevel2: "Final Settlement" },
  { docType: "VariationOrder", label: "Variation Order (VO)", amharic: "የስራ ለውጥ ትዕዛዝ", module: "CONTRACTS", isSubmittable: true, sensitiveLevel1: "Financial Impact" },
  { docType: "ContractClaim", label: "Contract Claim (Cl. 20.1)", amharic: "የውል ይገባኛል ጥያቄ", module: "CONTRACTS", isSubmittable: true, sensitiveLevel1: "Quantum & EOT" },
  { docType: "SubcontractAgreement", label: "Subcontract Agreement", amharic: "የንዑስ ተቋራጭ ውል", module: "CONTRACTS", isSubmittable: true, sensitiveLevel1: "Rates & Guarantees" },

  // PROJECTS
  { docType: "Project", label: "Project Master", amharic: "የፕሮጀክት መዝገብ", module: "PROJECTS", isSubmittable: false, sensitiveLevel1: "Contract Value & Margin" },
  { docType: "BoqItem", label: "BOQ & Cost Breakdown", amharic: "ቢኦኪው እና ዋጋ", module: "PROJECTS", isSubmittable: false, sensitiveLevel1: "Unit Rate & Markup" },
  { docType: "SiteMeasurementSheet", label: "Measurement Sheet (OF-035)", amharic: "የመለኪያ ወረቀት", module: "PROJECTS", isSubmittable: true, sensitiveLevel1: "Certified Quantity" },
  { docType: "SiteDailyDiary", label: "Site Daily Diary (OF-005)", amharic: "ዕለታዊ የሳይት ማስታወሻ", module: "PROJECTS", isSubmittable: true },

  // HR & PAYROLL
  { docType: "Employee", label: "Employee Master", amharic: "የሰራተኞች መዝገብ", module: "HR", isSubmittable: false, sensitiveLevel1: "Basic Salary & Pension Settings", executiveLevel2: "TIN / Bank / Disciplinary" },
  { docType: "PayrollRecord", label: "Payroll Run & Sheet", amharic: "የደመወዝ ዝርዝር", module: "HR", isSubmittable: true, sensitiveLevel1: "Gross, OT, Tax, Pension & Net", executiveLevel2: "Approve & Lock Payroll" },
  { docType: "PersonnelAction", label: "Personnel Action / Rehire", amharic: "የሰራተኛ እርምጃ", module: "HR", isSubmittable: true, sensitiveLevel1: "Salary Adjustment" },
  { docType: "LeaveRequest", label: "Leave Request (OF-017)", amharic: "የእረፍት ጥያቄ", module: "HR", isSubmittable: true },
  { docType: "EmployeeLoan", label: "Employee Loan (OF-016)", amharic: "የሰራተኛ ብድር", module: "HR", isSubmittable: true, sensitiveLevel1: "Installment Schedule" },
  { docType: "DailyWorker", label: "Daily Manpower Registry", amharic: "የቀን ሰራተኛ", module: "HR", isSubmittable: false, sensitiveLevel1: "Daily Wage Rate" },

  // EQUIPMENT & FLEET
  { docType: "Equipment", label: "Equipment Master Register", amharic: "የማሽነሪዎች መዝገብ", module: "EQUIPMENT", isSubmittable: false, sensitiveLevel1: "Book Value & Status" },
  { docType: "EquipmentRentalAgreement", label: "Rented Machineries Agreement", amharic: "የማሽነሪ ኪራይ ውል", module: "EQUIPMENT", isSubmittable: true, sensitiveLevel1: "Agreed Op/Idle/Slab Rates" },
  { docType: "MachineryTimeRegister", label: "Daily Time Utilization", amharic: "ዕለታዊ የስራ ሰዓት", module: "EQUIPMENT", isSubmittable: true, sensitiveLevel1: "Lock & Void Register" },
  { docType: "RentedMachineryPaymentRequest", label: "Monthly Rental Payment", amharic: "ወርሃዊ የኪራይ ክፍያ", module: "EQUIPMENT", isSubmittable: true, sensitiveLevel1: "VAT/TOT, WHT & CPV Post" },
  { docType: "JobCard", label: "Maintenance & Job Card", amharic: "የጥገና ስራ ካርድ", module: "EQUIPMENT", isSubmittable: true, sensitiveLevel1: "Parts & Outsourced Cost" },
  { docType: "FuelDispenseLog", label: "Fuel Logistics & Bowsers", amharic: "የነዳጅ ስርጭት", module: "FLEET", isSubmittable: true, sensitiveLevel1: "Dipstick Reconciliation" },

  // HSE, AUDIT, DOCUMENTS & SYSTEM
  { docType: "SafetyIncident", label: "HSE Incident Report (OF-071)", amharic: "የደህንነት አደጋ ሪፖርት", module: "HSE", isSubmittable: true },
  { docType: "AuditFinding", label: "Internal Audit / NCR (OF-014)", amharic: "የኦዲት ግኝት", module: "AUDIT", isSubmittable: true },
  { docType: "DocumentRecord", label: "Controlled Document Vault", amharic: "የሰነድ ማህደር", module: "DOCUMENTS", isSubmittable: true },
  { docType: "Role", label: "Role & Permission Manager", amharic: "ሚናዎችና ፈቃዶች", module: "SYSTEM", isSubmittable: false, executiveLevel2: "System Governance Override" },
  { docType: "ApprovalWorkflowDefinition", label: "Workflow Definitions", amharic: "የፍቃድ ሂደት", module: "SYSTEM", isSubmittable: false, executiveLevel2: "Publish Active Versions" },
];

export const ALLOW_SCOPE_DOCTYPES = [
  { value: "Project", label: "Project (Site Restriction)" },
  { value: "Department", label: "Department" },
  { value: "WorkLocation", label: "Branch / Work Location" },
  { value: "Store", label: "Warehouse / Store" },
  { value: "CostCategory", label: "Cost Category" },
] as const;

export interface WorkflowStateNode {
  state: string;
  docStatus: 0 | 1 | 2; // 0 = Draft, 1 = Submitted, 2 = Cancelled
  style: "slate" | "blue" | "amber" | "purple" | "emerald" | "rose";
  allowEditRole: string;
  isFinal?: boolean;
  isReject?: boolean;
}

export interface WorkflowTransitionRule {
  state: string;
  action: "Submit" | "Review" | "Check" | "Approve" | "Reject" | "Return" | "Cancel" | "Escalate" | "Request Info";
  nextState: string;
  allowedRole: string;
  condition: string; // e.g. "amount >= 50000" or ""
  requireComment?: boolean;
  requireAttachment?: boolean;
  selfApprovalBlock?: boolean;
}

export function getDefaultStatesFromSteps(
  steps: Array<{ stepName: string; requiredRoleCode?: string | null; stepNumber?: number }>
): WorkflowStateNode[] {
  const states: WorkflowStateNode[] = [
    { state: "Draft", docStatus: 0, style: "slate", allowEditRole: "ALL" },
  ];
  steps.forEach((s, idx) => {
    const label = idx === steps.length - 1 ? `Pending Final Approval` : `Pending ${s.stepName.slice(0, 22)}`;
    states.push({
      state: label,
      docStatus: 0,
      style: idx === steps.length - 1 ? "purple" : idx % 2 === 0 ? "amber" : "blue",
      allowEditRole: s.requiredRoleCode || "ROLE_SYS_ADMIN",
    });
  });
  states.push({ state: "Approved", docStatus: 1, style: "emerald", allowEditRole: "ROLE_SYS_ADMIN", isFinal: true });
  states.push({ state: "Returned", docStatus: 0, style: "amber", allowEditRole: "ALL" });
  states.push({ state: "Rejected", docStatus: 2, style: "rose", allowEditRole: "ROLE_SYS_ADMIN", isFinal: true, isReject: true });
  return states;
}

export function getDefaultTransitionsFromSteps(
  steps: Array<{ stepName: string; requiredRoleCode?: string | null; minAmount?: number | null; maxAmount?: number | null }>
): WorkflowTransitionRule[] {
  const states = getDefaultStatesFromSteps(steps);
  const pendingStates = states.slice(1, 1 + steps.length);
  const rules: WorkflowTransitionRule[] = [];

  if (pendingStates.length === 0) {
    return [
      { state: "Draft", action: "Submit", nextState: "Approved", allowedRole: "ROLE_SYS_ADMIN", condition: "", selfApprovalBlock: true },
    ];
  }

  rules.push({
    state: "Draft",
    action: "Submit",
    nextState: pendingStates[0].state,
    allowedRole: "ALL",
    condition: "",
  });

  pendingStates.forEach((ps, idx) => {
    const step = steps[idx];
    const nextState = idx === pendingStates.length - 1 ? "Approved" : pendingStates[idx + 1].state;
    const condParts: string[] = [];
    if (step.minAmount && step.minAmount > 0) condParts.push(`amount >= ${step.minAmount}`);
    if (step.maxAmount && step.maxAmount > 0) condParts.push(`amount <= ${step.maxAmount}`);

    rules.push({
      state: ps.state,
      action: idx === pendingStates.length - 1 ? "Approve" : "Check",
      nextState,
      allowedRole: step.requiredRoleCode || "ROLE_SYS_ADMIN",
      condition: condParts.join(" AND "),
      selfApprovalBlock: true,
    });
    rules.push({
      state: ps.state,
      action: "Return",
      nextState: "Returned",
      allowedRole: step.requiredRoleCode || "ROLE_SYS_ADMIN",
      condition: "",
      requireComment: true,
    });
    rules.push({
      state: ps.state,
      action: "Reject",
      nextState: "Rejected",
      allowedRole: step.requiredRoleCode || "ROLE_SYS_ADMIN",
      condition: "",
      requireComment: true,
    });
  });

  rules.push({
    state: "Returned",
    action: "Submit",
    nextState: pendingStates[0].state,
    allowedRole: "ALL",
    condition: "",
  });

  return rules;
}

export function safeParseStatesJson(
  raw: string | null | undefined,
  fallbackSteps: Array<{ stepName: string; requiredRoleCode?: string | null; stepNumber: number }>
): WorkflowStateNode[] {
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch {}
  }
  return getDefaultStatesFromSteps(fallbackSteps);
}

export function safeParseTransitionsJson(
  raw: string | null | undefined,
  fallbackSteps: Array<{ stepName: string; requiredRoleCode?: string | null; minAmount?: number | null; maxAmount?: number | null }>
): WorkflowTransitionRule[] {
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch {}
  }
  return getDefaultTransitionsFromSteps(fallbackSteps);
}

/**
 * Safe deterministic condition evaluator — NEVER uses eval() or new Function().
 * Supports clauses joined by AND / OR:
 *   amount >= 50000 AND department == 'FINANCE'
 *   category IN ['FUEL', 'MAINTENANCE']
 */
export function evaluateConditionExpression(
  expression: string | null | undefined,
  ctx: Record<string, string | number | boolean | null | undefined>
): { matched: boolean; reason: string } {
  const expr = (expression || "").trim();
  if (!expr) return { matched: true, reason: "Always applies (no condition)" };

  const orGroups = expr.split(/\s+OR\s+/i);
  for (const orGroup of orGroups) {
    const andClauses = orGroup.split(/\s+AND\s+/i);
    let allPassed = true;
    const reasons: string[] = [];

    for (const rawClause of andClauses) {
      const clause = rawClause.trim().replace(/^\(|\)$/g, "");
      if (!clause) continue;

      // IN operator: field IN ['A', 'B']
      const inMatch = clause.match(/^([a-zA-Z0-9_]+)\s+IN\s+\[(.+)\]$/i);
      if (inMatch) {
        const field = inMatch[1];
        const items = inMatch[2].split(",").map((s) => s.trim().replace(/^['"]|['"]$/g, "").toLowerCase());
        const actual = String(ctx[field] ?? "").toLowerCase();
        const ok = items.includes(actual);
        if (!ok) allPassed = false;
        reasons.push(`${field}("${actual}") IN [${items.join(",")}] => ${ok ? "TRUE" : "FALSE"}`);
        continue;
      }

      // Comparison: field op value
      const cmpMatch = clause.match(/^([a-zA-Z0-9_]+)\s*(>=|<=|!=|==|>|<|=)\s*(.+)$/);
      if (cmpMatch) {
        const field = cmpMatch[1];
        const op = cmpMatch[2];
        const rhsRaw = cmpMatch[3].trim().replace(/^['"]|['"]$/g, "");
        const lhsVal = ctx[field];
        const rhsNum = Number(rhsRaw);
        const lhsNum = Number(lhsVal);
        const numericMode = !isNaN(rhsNum) && !isNaN(lhsNum) && rhsRaw !== "" && lhsVal !== "" && lhsVal !== null && lhsVal !== undefined;

        let ok = false;
        if (numericMode) {
          if (op === ">=") ok = lhsNum >= rhsNum;
          else if (op === "<=") ok = lhsNum <= rhsNum;
          else if (op === ">") ok = lhsNum > rhsNum;
          else if (op === "<") ok = lhsNum < rhsNum;
          else if (op === "==" || op === "=") ok = lhsNum === rhsNum;
          else if (op === "!=") ok = lhsNum !== rhsNum;
        } else {
          const lStr = String(lhsVal ?? "").toLowerCase();
          const rStr = rhsRaw.toLowerCase();
          if (op === "==" || op === "=") ok = lStr === rStr;
          else if (op === "!=") ok = lStr !== rStr;
        }

        if (!ok) allPassed = false;
        reasons.push(`${field}(${lhsVal ?? "null"}) ${op} ${rhsRaw} => ${ok ? "TRUE" : "FALSE"}`);
      } else {
        reasons.push(`Unrecognized clause "${clause}" (ignored)`);
      }
    }

    if (allPassed) {
      return { matched: true, reason: reasons.join(" AND ") || "Matched" };
    }
  }

  return { matched: false, reason: `Did not satisfy: ${expr}` };
}

export const DEFAULT_ROLE_PROFILE_SPECS = [
  {
    code: "PROF_EXEC_BOARD",
    name: "Executive Leadership Profile",
    category: "EXECUTIVE",
    description: "Executive oversight and L4–L5 authorization across Finance, Commercial, Contracts, and Operations.",
    roleCodes: ["ROLE_FIN_DIR", "ROLE_COMM_DIR"],
  },
  {
    code: "PROF_FINANCE_CTRL",
    name: "Finance & Treasury Controller",
    category: "MANAGEMENT",
    description: "Accounts payable, bank checks, GL journals, VAT/WHT declarations, budgets, and payroll disbursement.",
    roleCodes: ["ROLE_FIN_DIR", "ROLE_FIN_ACC"],
  },
  {
    code: "PROF_COMMERCIAL",
    name: "Commercial & Contracts Profile",
    category: "MANAGEMENT",
    description: "Subcontractor IPCs, variations, claims, guarantees, and commercial contract administration.",
    roleCodes: ["ROLE_COMM_DIR", "ROLE_CON_MGR"],
  },
  {
    code: "PROF_PROJECT_OPS",
    name: "Site Project Operations Profile",
    category: "OPERATIONAL",
    description: "Project management, site measurements, daily diaries, material requisitions, and equipment deployment.",
    roleCodes: ["ROLE_PMO_MGR", "ROLE_ENG_RES"],
  },
  {
    code: "PROF_PROCUREMENT_SC",
    name: "Procurement & Supply Chain Profile",
    category: "OPERATIONAL",
    description: "Purchase requisitions, RFQ comparison, purchase orders, vendor management, and MoF 19–23 store controls.",
    roleCodes: ["ROLE_PRC_MGR", "ROLE_PRC_OFF", "ROLE_SCM_MGR", "ROLE_SCM_STR"],
  },
  {
    code: "PROF_EQP_FLEET",
    name: "Equipment & Fleet Operations Profile",
    category: "OPERATIONAL",
    description: "Machinery master, rented agreements, daily time utilization, maintenance job cards, and fuel bowsers.",
    roleCodes: ["ROLE_EQP_DIR", "ROLE_EQP_WRK", "ROLE_FLT_DSP"],
  },
  {
    code: "PROF_HR_PAYROLL",
    name: "HR & Payroll Administration Profile",
    category: "MANAGEMENT",
    description: "Employee master, attendance, daily manpower, personnel actions, flexible pension, and monthly payroll.",
    roleCodes: ["ROLE_HRM_DIR"],
  },
  {
    code: "PROF_HSE_COMPLIANCE",
    name: "HSE & Environmental Safety Profile",
    category: "COMPLIANCE",
    description: "Safety incidents (OF-071), toolbox talks, PPE audits, and occupational medical claims.",
    roleCodes: ["ROLE_HSE_MGR"],
  },
  {
    code: "PROF_AUDIT_COMP",
    name: "Internal Audit & Compliance Profile",
    category: "COMPLIANCE",
    description: "Read-only enterprise audit access, SoD inspection, NCR findings, and controlled document vault.",
    roleCodes: ["ROLE_AUD_INT"],
  },
] as const;

export function buildDefaultMatrixRuleForRole(role: {
  id: string;
  code: string | null;
  category: string;
  approvalLevel: number;
  canApprove: boolean;
}, doc: ErpDocTypeMeta) {
  const code = (role.code || "").toUpperCase();
  const isSysAdmin = code === "ROLE_SYS_ADMIN" || role.category === "SYSTEM";
  const isAuditor = code === "ROLE_AUD_INT" || code.includes("AUDITOR");
  const isExec = role.approvalLevel >= 4 || role.category === "EXECUTIVE";

  const moduleOwnerMatch =
    (code === "ROLE_FIN_DIR" && doc.module === "FINANCE") ||
    (code === "ROLE_FIN_ACC" && doc.module === "FINANCE") ||
    (code === "ROLE_PRC_MGR" && (doc.module === "PROCUREMENT" || doc.docType === "MaterialRequest")) ||
    (code === "ROLE_PRC_OFF" && (doc.module === "PROCUREMENT" && doc.docType !== "Supplier")) ||
    (code === "ROLE_SCM_MGR" && (doc.module === "WAREHOUSE" || doc.docType === "PurchaseRequisition")) ||
    (code === "ROLE_SCM_STR" && doc.module === "WAREHOUSE" && doc.docType !== "DisposalRecord") ||
    (code === "ROLE_EQP_DIR" && (doc.module === "EQUIPMENT" || doc.module === "FLEET")) ||
    (code === "ROLE_EQP_WRK" && ["JobCard", "Equipment", "MachineryTimeRegister"].includes(doc.docType)) ||
    (code === "ROLE_FLT_DSP" && (doc.module === "FLEET" || doc.docType === "MachineryTimeRegister")) ||
    (code === "ROLE_HRM_DIR" && doc.module === "HR") ||
    (code === "ROLE_HSE_MGR" && doc.module === "HSE") ||
    (code === "ROLE_COMM_DIR" && doc.module === "CONTRACTS") ||
    (code === "ROLE_CON_MGR" && doc.module === "CONTRACTS") ||
    (code === "ROLE_PMO_MGR" && (doc.module === "PROJECTS" || doc.docType === "MaterialRequest" || doc.docType === "PurchaseRequisition")) ||
    (code === "ROLE_ENG_RES" && (doc.module === "PROJECTS" || doc.docType === "MaterialRequest" || doc.docType === "MachineryTimeRegister"));

  if (isSysAdmin) {
    return {
      roleId: role.id,
      docType: doc.docType,
      module: doc.module,
      permLevel: 0,
      canSelect: true,
      canRead: true,
      canWrite: true,
      canCreate: true,
      canDelete: true,
      canSubmit: doc.isSubmittable,
      canCancel: doc.isSubmittable,
      canAmend: doc.isSubmittable,
      canApprove: true,
      canReport: true,
      canExport: true,
      canImport: true,
      canPrint: true,
      canEmail: true,
      canShare: true,
      ifOwner: false,
    };
  }

  if (isAuditor) {
    return {
      roleId: role.id,
      docType: doc.docType,
      module: doc.module,
      permLevel: 0,
      canSelect: true,
      canRead: true,
      canWrite: doc.module === "AUDIT",
      canCreate: doc.module === "AUDIT",
      canDelete: false,
      canSubmit: doc.module === "AUDIT",
      canCancel: false,
      canAmend: false,
      canApprove: doc.module === "AUDIT",
      canReport: true,
      canExport: true,
      canImport: false,
      canPrint: true,
      canEmail: false,
      canShare: false,
      ifOwner: false,
    };
  }

  if (moduleOwnerMatch) {
    const isApproverRole = doc.isSubmittable && role.canApprove;
    const isSodApproverOnly =
      (code === "ROLE_PRC_MGR" && doc.docType === "PurchaseOrder") ||
      (code === "ROLE_FIN_DIR" && doc.docType === "JournalEntry");
    return {
      roleId: role.id,
      docType: doc.docType,
      module: doc.module,
      permLevel: 0,
      canSelect: true,
      canRead: true,
      canWrite: isSodApproverOnly ? false : true,
      canCreate: isSodApproverOnly ? false : true,
      canDelete: isSodApproverOnly ? false : role.approvalLevel >= 3,
      canSubmit: isSodApproverOnly ? false : doc.isSubmittable,
      canCancel: doc.isSubmittable && role.approvalLevel >= 4,
      canAmend: isSodApproverOnly ? false : doc.isSubmittable,
      canApprove: isApproverRole,
      canReport: true,
      canExport: role.approvalLevel >= 2,
      canImport: isSodApproverOnly ? false : role.approvalLevel >= 3,
      canPrint: true,
      canEmail: role.approvalLevel >= 2,
      canShare: role.approvalLevel >= 3,
      ifOwner: role.approvalLevel === 1 && !["ROLE_SCM_STR", "ROLE_FLT_DSP"].includes(code),
    };
  }

  if (isExec) {
    return {
      roleId: role.id,
      docType: doc.docType,
      module: doc.module,
      permLevel: 0,
      canSelect: true,
      canRead: true,
      canWrite: false,
      canCreate: false,
      canDelete: false,
      canSubmit: false,
      canCancel: doc.isSubmittable && role.approvalLevel >= 5,
      canAmend: false,
      canApprove: doc.isSubmittable && role.canApprove,
      canReport: true,
      canExport: true,
      canImport: false,
      canPrint: true,
      canEmail: true,
      canShare: true,
      ifOwner: false,
    };
  }

  // Operational roles always get Read + Select on Documents vault
  if (doc.docType === "DocumentRecord") {
    return {
      roleId: role.id,
      docType: doc.docType,
      module: doc.module,
      permLevel: 0,
      canSelect: true,
      canRead: true,
      canWrite: false,
      canCreate: false,
      canDelete: false,
      canSubmit: false,
      canCancel: false,
      canAmend: false,
      canApprove: false,
      canReport: false,
      canExport: false,
      canImport: false,
      canPrint: true,
      canEmail: false,
      canShare: false,
      ifOwner: false,
    };
  }

  return null;
}

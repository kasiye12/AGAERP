import { ERP_DOCTYPES, ErpDocTypeMeta } from "./erpnextPermissions";

export interface WorkflowDocumentTypeMeta {
  entityType: string;
  defaultCode: string;
  module: string;
  shortTab: string;
  label: string;
  amharicLabel: string;
  description: string;
  categories: string[];
  isCore?: boolean;
}

export const WORKFLOW_DOCUMENT_TYPES: WorkflowDocumentTypeMeta[] = [
  {
    entityType: "MaterialRequest",
    defaultCode: "WF_MATERIAL_REQ",
    module: "WAREHOUSE",
    shortTab: "MATERIAL",
    label: "Material Requests (MR / SR)",
    amharicLabel: "የሳይት እቃ መጠየቂያ",
    description: "Store bin balance, BOQ technical verification, and project issuance clearance.",
    categories: ["GENERAL", "MR_EQ"],
  },
  {
    entityType: "PurchaseRequisition",
    defaultCode: "WF_PURCHASE_REQ",
    module: "PROCUREMENT",
    shortTab: "PURCHASE_REQ",
    label: "Purchase Requests (PR)",
    amharicLabel: "የግዢ መጠየቂያ",
    description: "Site/department procurement need validation prior to RFQ solicitation.",
    categories: ["NORMAL", "HIGH", "EMERGENCY", "SITE_OPERATIONS", "WORKSHOP_FLEET", "CIVIL_WORKS", "HEAD_OFFICE"],
  },
  {
    entityType: "PurchaseOrder",
    defaultCode: "WF_PURCHASE_ORDER",
    module: "PROCUREMENT",
    shortTab: "PO",
    label: "Purchase Orders (PO / LPO)",
    amharicLabel: "የግዢ ትዕዛዝ",
    description: "Vendor selection, comparative bid audit, and financial commitment approval.",
    categories: ["MATERIAL", "SERVICE", "EQUIPMENT", "URGENT"],
  },
  {
    entityType: "PaymentVoucher",
    defaultCode: "WF_PAYMENT_VOUCHER",
    module: "FINANCE",
    shortTab: "PAYMENT_VOUCHER",
    label: "Payment Requests / Vouchers (PV-01)",
    amharicLabel: "የክፍያ ሰነድ (PV-01)",
    description: "Accounts payable disbursement audit, statutory WHT check, and treasury release.",
    categories: ["MATERIAL_SUPPLY", "SUBCONTRACT_WORK", "EQUIPMENT_RENTAL", "SITE_OPERATIONS", "PROFESSIONAL_FEES"],
  },
  {
    entityType: "PaymentCertificate",
    defaultCode: "WF_PAYMENT_CERT",
    module: "CONTRACTS",
    shortTab: "PAYMENT",
    label: "Subcontractor Payment Certificates (IPC)",
    amharicLabel: "የንዑስ ተቋራጭ ክፍያ ሰርተፊኬት",
    description: "Joint site take-off valuation, FIDIC contract review, and executive sign-off.",
    categories: ["INTERIM", "FINAL", "VARIATION"],
  },
  {
    entityType: "PersonnelAction",
    defaultCode: "WF_PERSONNEL_ACTION",
    module: "HR",
    shortTab: "PERSONNEL_ACTION",
    label: "Employee Transfers & HR Actions",
    amharicLabel: "የሰራተኞች ዝውውርና የሰው ኃይል እርምጃ",
    description: "Employee site transfers, promotions, exit clearances, and status changes.",
    categories: ["TRANSFER_EMPLOYEE", "BULK_TRANSFER", "PROMOTE_EMPLOYEE", "CANCELLATION_REQUEST", "CHANGE_REQUEST"],
  },
  {
    entityType: "LeaveRequest",
    defaultCode: "WF_LEAVE_REQ",
    module: "HR",
    shortTab: "LEAVE",
    label: "Leave Requests (LR-01)",
    amharicLabel: "የሰራተኞች ፈቃድ መጠየቂያ",
    description: "Operational relief coverage review and statutory HR entitlement verification.",
    categories: ["ANNUAL", "SICK", "MATERNITY", "PATERNITY", "FAMILY_EVENT", "CIVIC_DUTY", "TRAINING", "UNPAID"],
  },
  {
    entityType: "EmployeeLoan",
    defaultCode: "WF_EMPLOYEE_LOAN",
    module: "HR",
    shortTab: "LOAN",
    label: "Employee Loans & Advances",
    amharicLabel: "የሰራተኞች ብድርና ቅድመ ክፍያ",
    description: "Payroll deduction capacity screening and treasury loan disbursement sign-off.",
    categories: ["PERSONAL_LOAN", "EMERGENCY_LOAN", "SALARY_ADVANCE", "MEDICAL_LOAN", "HOUSING_LOAN"],
  },
  {
    entityType: "JobCard",
    defaultCode: "WF_JOB_CARD",
    module: "EQUIPMENT",
    shortTab: "JOB_CARD",
    label: "Equipment Maintenance Job Cards",
    amharicLabel: "የማሽነሪ ጥገና ማዘዣ",
    description: "Mechanical breakdown diagnostics, spare parts authorization, and plant release.",
    categories: ["PREVENTIVE", "BREAKDOWN", "OVERHAUL"],
  },
  {
    entityType: "MedicalClaim",
    defaultCode: "WF_MEDICAL_CLAIM",
    module: "HSE",
    shortTab: "CLAIM",
    label: "Medical & OSH Claims",
    amharicLabel: "የህክምና ወጪ ማካካሻ",
    description: "HSE medical documentation validation and finance reimbursement clearance.",
    categories: ["OSH", "OUTPATIENT", "INPATIENT"],
  },
  {
    entityType: "IctTicket",
    defaultCode: "WF_ICT_OPERATIONS",
    module: "ICT",
    shortTab: "ICT",
    label: "ICT Service & Asset Requests",
    amharicLabel: "የአይሲቲ አገልግሎት መጠየቂያ",
    description: "IT infrastructure provisioning, access request, and hardware asset allocation.",
    categories: ["HARDWARE", "SOFTWARE", "NETWORK", "SECURITY"],
  },
  {
    entityType: "PerDiemClaim",
    defaultCode: "WF_PER_DIEM_CLAIM",
    module: "HR",
    shortTab: "PER_DIEM",
    label: "Per Diem & Field Travel Claims (ሞዴል ፒዲ-01)",
    amharicLabel: "የውሎ አበልና የመስክ ጉዞ ማረጋገጫ",
    description: "Field mission subsistence, travel distance (>25km tax exemption test), and payroll settlement.",
    categories: ["FIELD_MISSION", "SITE_SUPERVISION", "PROJECT_DEPLOYMENT", "TRAINING_WORKSHOP", "IN_CITY_LOCAL"],
  },
  {
    entityType: "NonInventoryPayment",
    defaultCode: "WF_NON_INVENTORY",
    module: "FINANCE",
    shortTab: "NON_INVENTORY",
    label: "Non-Inventory Payment Requests (NIP-01)",
    amharicLabel: "ቀጥተኛ ያልሆኑ የክፍያ ጥያቄዎች (ነዳጅ፣ ትራንስፖርት፣ አበል)",
    description: "Operational expenditure approval for fuel, haulage transport, site per diem, utilities, and work advances.",
    categories: [
      "WORK_ADVANCE",
      "TRANSPORTATION",
      "FUEL_LUBRICANT",
      "TRAVEL_ACCOMMODATION",
      "PER_DIEM",
      "OFFICE_ADMIN",
      "UTILITY",
      "MAINTENANCE_REPAIR",
      "OTHER_OPERATIONAL",
    ],
  },
];

/**
 * Returns the full catalog of ERP document types eligible for Approval Workflows:
 * - All 13 rich core workflow document definitions first (preserving bilingual metadata & categories)
 * - Followed by all remaining documents from the 178-document ERP_DOCTYPES registry
 * - Optionally merged with custom DocTypes created by System Admin
 */
export function getAllWorkflowDocumentTypes(
  extraDocTypes: Array<{ docType: string; module: string }> = []
): WorkflowDocumentTypeMeta[] {
  const seen = new Set<string>();
  const list: WorkflowDocumentTypeMeta[] = [];

  for (const core of WORKFLOW_DOCUMENT_TYPES) {
    seen.add(core.entityType);
    list.push({ ...core, isCore: true });
  }

  // Prefer submittable docs first, then remaining master docs
  const orderedErp: ErpDocTypeMeta[] = [
    ...ERP_DOCTYPES.filter((d) => d.isSubmittable),
    ...ERP_DOCTYPES.filter((d) => !d.isSubmittable),
  ];

  for (const d of orderedErp) {
    if (seen.has(d.docType)) continue;
    seen.add(d.docType);
    const upperCode = d.docType.replace(/([a-z])([A-Z])/g, "$1_$2").toUpperCase();
    list.push({
      entityType: d.docType,
      defaultCode: `WF_${upperCode.slice(0, 24)}`,
      module: d.module,
      shortTab: upperCode,
      label: d.label,
      amharicLabel: d.amharic,
      description: `Approval workflow for ${d.label} (${d.module} module).`,
      categories: ["ALL"],
      isCore: false,
    });
  }

  for (const extra of extraDocTypes) {
    if (!extra.docType || seen.has(extra.docType)) continue;
    seen.add(extra.docType);
    const upperCode = extra.docType.replace(/([a-z])([A-Z])/g, "$1_$2").toUpperCase();
    list.push({
      entityType: extra.docType,
      defaultCode: `WF_${upperCode.slice(0, 24)}`,
      module: extra.module || "CUSTOM",
      shortTab: upperCode,
      label: extra.docType.replace(/([a-z])([A-Z])/g, "$1 $2"),
      amharicLabel: "ብጁ ሰነድ",
      description: `Custom admin-defined document approval workflow (${extra.module || "CUSTOM"}).`,
      categories: ["ALL"],
      isCore: false,
    });
  }

  return list;
}

export const ASSIGNEE_TYPE_OPTIONS = [
  { value: "ROLE", label: "Specific Role (RBAC Role)", hint: "Any active user holding the selected RBAC role or valid DoA delegation" },
  { value: "USER", label: "Specific User", hint: "Direct named user account assigned to this step" },
  { value: "POSITION", label: "Position / Job Title", hint: "Matches users with the configured job title / position" },
  { value: "DEPARTMENT_HEAD", label: "Department Head / Lead", hint: "Managers/Approvers belonging to the responsible department" },
  { value: "PROJECT_MANAGER", label: "Assigned Project Manager", hint: "Dynamically resolves the manager of the document's project" },
  { value: "MANAGEMENT_LEVEL", label: "Management Tier (L1–L5)", hint: "Any officer holding Authority Tier >= configured level" },
] as const;

export const EXECUTION_MODE_OPTIONS = [
  { value: "SEQUENTIAL", label: "Sequential Stage", hint: "Executes alone in its own stage before advancing to the next stage" },
  { value: "PARALLEL", label: "Parallel Stage", hint: "Runs concurrently with all other steps sharing the same Stage Order" },
] as const;

export const PARALLEL_QUORUM_OPTIONS = [
  { value: "ALL", label: "All Approvers Required (Unanimous)" },
  { value: "ANY", label: "First / Any Approver Advances Stage" },
] as const;

export const CONDITION_TYPE_OPTIONS = [
  { value: "ALWAYS", label: "Always Apply (No Restriction)" },
  { value: "AMOUNT_RANGE", label: "Transaction Amount Threshold (ETB)" },
  { value: "PROJECT", label: "Specific Project Assignment" },
  { value: "DEPARTMENT", label: "Responsible / Originator Department" },
  { value: "CATEGORY", label: "Document Category / Type" },
  { value: "COMPOSITE", label: "Multi-Criteria Rule (Amount + Scope + Expression)" },
] as const;

export const MANAGEMENT_LEVEL_LABELS: Record<number, string> = {
  1: "L1 • Originator / Site Officer",
  2: "L2 • Resident Eng / Reviewer",
  3: "L3 • Dept / Project Manager",
  4: "L4 • Corporate / Functional Director",
  5: "L5 • General Manager / Board",
};

export interface StructuredConditionRule {
  field: "amount" | "department" | "projectId" | "category" | "urgency" | "days";
  operator: "GT" | "GTE" | "LT" | "LTE" | "EQ" | "NEQ" | "IN" | "CONTAINS";
  value: string;
}

export function normalizeEntityType(input: string): {
  entityType: string;
  shortTab: string;
  defaultCode: string;
  label: string;
} {
  const exact = WORKFLOW_DOCUMENT_TYPES.find(
    (d) =>
      d.entityType.toLowerCase() === input.toLowerCase() ||
      d.shortTab.toLowerCase() === input.toLowerCase() ||
      d.defaultCode.toLowerCase() === input.toLowerCase()
  );
  if (exact) {
    return {
      entityType: exact.entityType,
      shortTab: exact.shortTab,
      defaultCode: exact.defaultCode,
      label: exact.label,
    };
  }

  const upper = input.toUpperCase().replace(/[-_\s]/g, "");
  if (upper === "PAYMENT" || upper.includes("PAYMENTCERT") || upper.includes("IPC")) {
    return normalizeEntityType("PaymentCertificate");
  }
  if (upper.includes("VOUCHER") || upper === "PV") {
    return normalizeEntityType("PaymentVoucher");
  }
  if (upper.includes("PURCHASEREQ") || upper === "PR") {
    return normalizeEntityType("PurchaseRequisition");
  }
  if (upper.includes("PURCHASE") || upper === "PO") {
    return normalizeEntityType("PurchaseOrder");
  }
  if (upper.includes("MATERIAL") || upper === "MR") {
    return normalizeEntityType("MaterialRequest");
  }
  if (upper.includes("PERSONNEL") || upper.includes("TRANSFER")) {
    return normalizeEntityType("PersonnelAction");
  }
  if (upper.includes("LEAVE")) {
    return normalizeEntityType("LeaveRequest");
  }
  if (upper.includes("JOBCARD")) {
    return normalizeEntityType("JobCard");
  }
  if (upper.includes("CLAIM") || upper.includes("MEDICAL")) {
    return normalizeEntityType("MedicalClaim");
  }
  if (upper.includes("LOAN")) {
    return normalizeEntityType("EmployeeLoan");
  }
  if (upper.includes("PERDIEM") || upper.includes("PDCLAIM") || upper === "PD") {
    return normalizeEntityType("PerDiemClaim");
  }
  if (upper.includes("ICT")) {
    return normalizeEntityType("IctTicket");
  }
  if (
    upper.includes("NONINVENTORY") ||
    upper === "NIP" ||
    upper.includes("WORKADVANCE") ||
    upper.includes("FUEL") ||
    upper === "NON_INVENTORY"
  ) {
    return normalizeEntityType("NonInventoryPayment");
  }

  return {
    entityType: input,
    shortTab: input.toUpperCase(),
    defaultCode: `WF_${input.toUpperCase().replace(/[^A-Z0-9]+/g, "_")}`,
    label: input,
  };
}

export function formatAssigneeLabel(step: {
  assigneeType?: string | null;
  requiredRoleCode?: string | null;
  assigneeUserName?: string | null;
  assigneePosition?: string | null;
  responsibleDepartment?: string | null;
  managementLevel?: number | null;
  approvalLevel?: number | null;
}): string {
  switch (step.assigneeType) {
    case "USER":
      return `User: ${step.assigneeUserName || "Named Approver"}`;
    case "POSITION":
      return `Position: ${step.assigneePosition || "Authorized Title"}`;
    case "DEPARTMENT_HEAD":
      return `Dept Lead: ${step.responsibleDepartment || "Originating Dept"}`;
    case "PROJECT_MANAGER":
      return `Project Manager (Site PM)`;
    case "MANAGEMENT_LEVEL":
      return `Mgmt Tier L${step.managementLevel || step.approvalLevel || 3}+`;
    case "ROLE":
    default:
      return `Role: ${step.requiredRoleCode || "ROLE_PMO_MGR"}`;
  }
}

export function buildConditionSummary(step: {
  conditionType?: string | null;
  minAmount?: number | null;
  maxAmount?: number | null;
  projectIdsJson?: string | null;
  departmentsJson?: string | null;
  categoriesJson?: string | null;
  conditionExpression?: string | null;
}): string {
  const parts: string[] = [];
  const min = step.minAmount ?? 0;
  const max = step.maxAmount ?? null;
  if (min > 0 || max !== null) {
    parts.push(
      max !== null
        ? `${Number(min).toLocaleString()}–${Number(max).toLocaleString()} ETB`
        : `>= ${Number(min).toLocaleString()} ETB`
    );
  }
  try {
    if (step.projectIdsJson) {
      const arr = JSON.parse(step.projectIdsJson);
      if (Array.isArray(arr) && arr.length > 0) parts.push(`${arr.length} Project(s)`);
    }
  } catch {}
  try {
    if (step.departmentsJson) {
      const arr = JSON.parse(step.departmentsJson);
      if (Array.isArray(arr) && arr.length > 0) parts.push(`Dept: ${arr.join(", ")}`);
    }
  } catch {}
  try {
    if (step.categoriesJson) {
      const arr = JSON.parse(step.categoriesJson);
      if (Array.isArray(arr) && arr.length > 0) parts.push(`Category: ${arr.join(", ")}`);
    }
  } catch {}
  try {
    if (step.conditionExpression) {
      const rules = JSON.parse(step.conditionExpression);
      if (Array.isArray(rules) && rules.length > 0) {
        parts.push(
          rules
            .map((r: StructuredConditionRule) => `${r.field} ${r.operator} ${r.value}`)
            .join(" AND ")
        );
      }
    }
  } catch {}
  if (parts.length === 0) return "Always Applies";
  return parts.join(" • ");
}

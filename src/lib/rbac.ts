/**
 * Enterprise RBAC Engine: Module-Level Segregation of Duties (SoD) & Navigation Filtering
 * Ensures non-admin users only see and access their authorized ERP modules.
 */

export interface UserAuthContext {
  id?: string;
  username?: string;
  role?: string;
  roleCode?: string;
  modules?: string[];
  permissions?: string[];
}

export const ENTERPRISE_MODULES_MAP: Record<
  string,
  { name: string; nameAmharic: string; shortCode: string; color: string }
> = {
  FINANCE: {
    name: "Finance & Treasury",
    nameAmharic: "የፋይናንስ እና ግምጃ ቤት አስተዳደር",
    shortCode: "FIN",
    color: "blue",
  },
  PROCUREMENT: {
    name: "Procurement & Sourcing",
    nameAmharic: "የግዢ እና አቅራቢዎች አስተዳደር",
    shortCode: "PRC",
    color: "emerald",
  },
  WAREHOUSE: {
    name: "Supply Chain & Warehouse",
    nameAmharic: "የእቃ ግምጃ ቤት እና ስርጭት",
    shortCode: "SCM",
    color: "amber",
  },
  EQUIPMENT: {
    name: "Heavy Equipment & Plant",
    nameAmharic: "ከባድ ማሽነሪዎች እና ጥገና",
    shortCode: "EQP",
    color: "orange",
  },
  FLEET: {
    name: "Fleet Logistics & Transport",
    nameAmharic: "የትራንስፖርት እና ስምሪት ቁጥጥር",
    shortCode: "FLT",
    color: "cyan",
  },
  PROJECTS: {
    name: "Project Delivery & Engineering",
    nameAmharic: "የፕሮጀክት ምህንድስና እና ሳይት ቁጥጥር",
    shortCode: "PMO",
    color: "indigo",
  },
  CONTRACTS: {
    name: "Contracts & Commercial",
    nameAmharic: "የኮንትራት እና የንግድ አስተዳደር (FIDIC)",
    shortCode: "CON",
    color: "violet",
  },
  HR: {
    name: "Human Capital & Payroll",
    nameAmharic: "የሰው ኃይል እና የደመወዝ አስተዳደር",
    shortCode: "HRM",
    color: "rose",
  },
  AUDIT: {
    name: "Internal Audit & Compliance",
    nameAmharic: "የውስጥ ኦዲት እና ክትትል",
    shortCode: "AUD",
    color: "teal",
  },
  HSE: {
    name: "Health, Safety & Facilities",
    nameAmharic: "የስራ ደህንነት እና ጠቅላላ አገልግሎት",
    shortCode: "HSE",
    color: "red",
  },
  DOCUMENTS: {
    name: "Document Management & Archival",
    nameAmharic: "የሰነድ ማህደር እና ዲጂታል ፓዶች",
    shortCode: "DOC",
    color: "emerald",
  },
  ICT: {
    name: "ICT Support & Helpdesk",
    nameAmharic: "የአይሲቲ ድጋፍ እና አይቲ ንብረቶች",
    shortCode: "ICT",
    color: "sky",
  },
  SYSTEM: {
    name: "System Administration & Security",
    nameAmharic: "የሲስተም አስተዳደር እና ደህንነት",
    shortCode: "SYS",
    color: "slate",
  },
};

/**
 * Standard module access assigned by canonical role code
 * Acts as high-reliability fallback when session tokens lack hydrated modules.
 */
const CANONICAL_ROLE_MODULE_MAPPING: Record<string, string[]> = {
  ROLE_SYS_ADMIN: [
    "FINANCE",
    "PROCUREMENT",
    "WAREHOUSE",
    "EQUIPMENT",
    "FLEET",
    "PROJECTS",
    "CONTRACTS",
    "HR",
    "AUDIT",
    "HSE",
    "DOCUMENTS",
    "ICT",
    "SYSTEM",
  ],
  ROLE_FIN_DIR: [
    "FINANCE",
    "PROCUREMENT",
    "CONTRACTS",
    "HR",
    "AUDIT",
    "SYSTEM",
    "DOCUMENTS",
  ],
  ROLE_PMO_MGR: [
    "PROCUREMENT",
    "WAREHOUSE",
    "EQUIPMENT",
    "PROJECTS",
    "CONTRACTS",
    "HR",
    "HSE",
    "DOCUMENTS",
  ],
  ROLE_FIN_ACC: ["FINANCE", "PROCUREMENT", "CONTRACTS", "SYSTEM", "DOCUMENTS"],
  ROLE_PRC_MGR: ["FINANCE", "PROCUREMENT", "WAREHOUSE", "DOCUMENTS"],
  ROLE_PRC_OFF: ["PROCUREMENT", "WAREHOUSE", "DOCUMENTS"],
  ROLE_SCM_MGR: ["PROCUREMENT", "WAREHOUSE", "FLEET", "DOCUMENTS"],
  ROLE_SCM_STR: ["WAREHOUSE", "DOCUMENTS"],
  ROLE_EQP_DIR: ["FINANCE", "EQUIPMENT", "FLEET", "DOCUMENTS"],
  ROLE_EQP_WRK: ["PROCUREMENT", "WAREHOUSE", "EQUIPMENT", "DOCUMENTS"],
  ROLE_FLT_DSP: ["FLEET", "DOCUMENTS"],
  ROLE_HRM_DIR: ["HR", "HSE", "DOCUMENTS"],
  ROLE_AUD_INT: [
    "FINANCE",
    "PROCUREMENT",
    "WAREHOUSE",
    "CONTRACTS",
    "AUDIT",
    "SYSTEM",
    "DOCUMENTS",
  ],
  ROLE_COMM_DIR: ["CONTRACTS", "DOCUMENTS"],
  ROLE_CON_MGR: ["FINANCE", "PROJECTS", "CONTRACTS", "DOCUMENTS"],
  ROLE_ENG_RES: ["PROCUREMENT", "WAREHOUSE", "PROJECTS", "HSE", "DOCUMENTS"],
  ROLE_HSE_MGR: ["HSE", "DOCUMENTS"],
};

/**
 * Extract active permitted enterprise modules for an authenticated user.
 */
export function getUserPermittedModules(user?: UserAuthContext | null): string[] {
  if (!user) return [];

  const roleCode = user.roleCode || "";
  const roleName = (user.role || "").toLowerCase();

  // Root Administrator has all modules
  if (roleCode === "ROLE_SYS_ADMIN" || roleName.includes("administrator")) {
    return Object.keys(ENTERPRISE_MODULES_MAP);
  }

  // Use explicit user.modules from database session if available
  if (user.modules && Array.isArray(user.modules) && user.modules.length > 0) {
    return user.modules;
  }

  // Lookup canonical code
  if (roleCode && CANONICAL_ROLE_MODULE_MAPPING[roleCode]) {
    return CANONICAL_ROLE_MODULE_MAPPING[roleCode];
  }

  // Match by role name keywords
  if (roleName.includes("storekeeper") || roleName.includes("store")) {
    return CANONICAL_ROLE_MODULE_MAPPING["ROLE_SCM_STR"];
  }
  if (roleName.includes("fleet") || roleName.includes("dispatch")) {
    return CANONICAL_ROLE_MODULE_MAPPING["ROLE_FLT_DSP"];
  }
  if (roleName.includes("procurement manager")) {
    return CANONICAL_ROLE_MODULE_MAPPING["ROLE_PRC_MGR"];
  }
  if (roleName.includes("purchas") || roleName.includes("procurement")) {
    return CANONICAL_ROLE_MODULE_MAPPING["ROLE_PRC_OFF"];
  }
  if (roleName.includes("accountant") || roleName.includes("accounting")) {
    return CANONICAL_ROLE_MODULE_MAPPING["ROLE_FIN_ACC"];
  }
  if (roleName.includes("finance director") || roleName.includes("cfo")) {
    return CANONICAL_ROLE_MODULE_MAPPING["ROLE_FIN_DIR"];
  }
  if (roleName.includes("equipment director") || roleName.includes("plant")) {
    return CANONICAL_ROLE_MODULE_MAPPING["ROLE_EQP_DIR"];
  }
  if (roleName.includes("workshop") || roleName.includes("mechanic")) {
    return CANONICAL_ROLE_MODULE_MAPPING["ROLE_EQP_WRK"];
  }
  if (roleName.includes("resident engineer") || roleName.includes("site engineer")) {
    return CANONICAL_ROLE_MODULE_MAPPING["ROLE_ENG_RES"];
  }
  if (roleName.includes("project manager")) {
    return CANONICAL_ROLE_MODULE_MAPPING["ROLE_PMO_MGR"];
  }
  if (roleName.includes("commercial")) {
    return CANONICAL_ROLE_MODULE_MAPPING["ROLE_COMM_DIR"];
  }
  if (roleName.includes("hr") || roleName.includes("payroll")) {
    return CANONICAL_ROLE_MODULE_MAPPING["ROLE_HRM_DIR"];
  }
  if (roleName.includes("audit")) {
    return CANONICAL_ROLE_MODULE_MAPPING["ROLE_AUD_INT"];
  }
  if (roleName.includes("safety") || roleName.includes("hse")) {
    return CANONICAL_ROLE_MODULE_MAPPING["ROLE_HSE_MGR"];
  }

  return ["DOCUMENTS"];
}

/**
 * Route access rule definition
 */
export interface RouteRule {
  path: string;
  exact?: boolean;
  requiredModule?: string;
  allowedRoles?: string[];
  publicAuth?: boolean;
}

const ROUTE_RULES: RouteRule[] = [
  // 1. Universal Authenticated Routes
  { path: "/", exact: true, publicAuth: true },
  { path: "/notifications", publicAuth: true },
  { path: "/verify", publicAuth: true },
  { path: "/help", publicAuth: true },
  { path: "/unauthorized", publicAuth: true },

  // 2. Executive Approvals & Business Intelligence
  { path: "/approvals", requiredModule: "MANAGEMENT_APPROVALS" },
  { path: "/analytics", requiredModule: "BUSINESS_INTELLIGENCE" },
  { path: "/reports", requiredModule: "ENTERPRISE_REPORTS" },

  // 3. Finance & Accounting
  { path: "/finance", requiredModule: "FINANCE" },

  // 4. Procurement & Supply Chain / Materials
  { path: "/materials/inventory", requiredModule: "WAREHOUSE_OR_PRC_OR_PMO" },
  { path: "/materials/deliveries", requiredModule: "WAREHOUSE" },
  { path: "/materials/requests", requiredModule: "WAREHOUSE_OR_PRC_OR_PMO" },
  { path: "/materials/disposal", requiredModule: "WAREHOUSE_OR_PRC" },
  { path: "/materials", exact: true, requiredModule: "WAREHOUSE_OR_PRC" },
  { path: "/procurement", requiredModule: "PROCUREMENT" },
  { path: "/import-export", requiredModule: "PROCUREMENT" },

  // 5. Heavy Equipment & Fleet Logistics
  { path: "/equipment", requiredModule: "EQUIPMENT" },
  { path: "/fleet", requiredModule: "FLEET" },

  // 6. Projects & Engineering
  { path: "/projects", requiredModule: "PROJECTS" },
  { path: "/boq-items", requiredModule: "PROJECTS" },
  { path: "/actual-costs", requiredModule: "PROJECTS" },
  { path: "/actual-costs/variance", requiredModule: "PROJECTS" },

  // 7. Contracts & Commercial
  { path: "/contracts", requiredModule: "CONTRACTS" },

  // 8. Documents & Digital Pads
  { path: "/documents", requiredModule: "DOCUMENTS" },

  // 9. Human Resources & Payroll
  { path: "/hr", requiredModule: "HR" },

  // 10. General Services & HSE
  { path: "/general-service", requiredModule: "HSE" },
  { path: "/fixed-assets", requiredModule: "HSE_OR_FIN" },
  { path: "/hse", requiredModule: "HSE" },

  // 11. Internal Audit & Supervision
  { path: "/audit", requiredModule: "AUDIT" },

  // 12. System Administration & Security Governance
  { path: "/api/settings", requiredModule: "SYSTEM" },
  { path: "/settings/workflows", requiredModule: "SYSTEM" },
  { path: "/settings/users", requiredModule: "SYSTEM" },
  { path: "/settings/roles", requiredModule: "SYSTEM" },
  { path: "/settings/taxes", requiredModule: "SYSTEM_OR_FINANCE" },
  { path: "/settings/audit-logs", requiredModule: "SYSTEM_OR_AUDIT" },
  { path: "/settings", exact: true, requiredModule: "SYSTEM" },
  { path: "/developers/api", requiredModule: "SYSTEM" },
];

/**
 * Check if user is authorized to access a given URL path.
 */
export function canUserAccessRoute(
  user: UserAuthContext | null | undefined,
  pathname: string
): { allowed: boolean; requiredModule?: string; moduleName?: string; reason?: string } {
  if (!user) {
    return { allowed: false, reason: "Authentication required." };
  }

  const roleCode = user.roleCode || "";
  const roleName = (user.role || "").toLowerCase();

  // Root Administrator has unconstrained clearance
  if (roleCode === "ROLE_SYS_ADMIN" || roleName.includes("administrator")) {
    return { allowed: true };
  }

  const userModules = new Set(getUserPermittedModules(user));

  // Find most specific matching rule
  const matchedRule = ROUTE_RULES.filter((rule) => {
    if (rule.exact) {
      return pathname === rule.path;
    }
    return pathname === rule.path || pathname.startsWith(`${rule.path}/`);
  }).sort((a, b) => b.path.length - a.path.length)[0];

  // If no specific rule matched, allow (or fallback to public)
  if (!matchedRule) {
    return { allowed: true };
  }

  // If rule is marked public to all authenticated users
  if (matchedRule.publicAuth) {
    return { allowed: true };
  }

  const req = matchedRule.requiredModule;

  // Module requirement evaluation
  if (req === "FINANCE") {
    const ok = userModules.has("FINANCE");
    return {
      allowed: ok,
      requiredModule: "FINANCE",
      moduleName: ENTERPRISE_MODULES_MAP.FINANCE.name,
      reason: "Requires Finance & Treasury clearance.",
    };
  }

  if (req === "PROCUREMENT") {
    const ok = userModules.has("PROCUREMENT");
    return {
      allowed: ok,
      requiredModule: "PROCUREMENT",
      moduleName: ENTERPRISE_MODULES_MAP.PROCUREMENT.name,
      reason: "Requires Procurement & Sourcing clearance.",
    };
  }

  if (req === "WAREHOUSE") {
    const ok = userModules.has("WAREHOUSE");
    return {
      allowed: ok,
      requiredModule: "WAREHOUSE",
      moduleName: ENTERPRISE_MODULES_MAP.WAREHOUSE.name,
      reason: "Requires Supply Chain & Warehouse clearance.",
    };
  }

  if (req === "WAREHOUSE_OR_PRC") {
    const ok = userModules.has("WAREHOUSE") || userModules.has("PROCUREMENT");
    return {
      allowed: ok,
      requiredModule: "WAREHOUSE",
      moduleName: "Supply Chain & Procurement",
      reason: "Requires Warehouse or Procurement clearance.",
    };
  }

  if (req === "WAREHOUSE_OR_PRC_OR_PMO") {
    const ok =
      userModules.has("WAREHOUSE") ||
      userModules.has("PROCUREMENT") ||
      userModules.has("PROJECTS");
    return {
      allowed: ok,
      requiredModule: "WAREHOUSE",
      moduleName: "Supply Chain / Project Engineering",
      reason: "Requires Material Requisition privileges.",
    };
  }

  if (req === "EQUIPMENT") {
    const ok = userModules.has("EQUIPMENT");
    return {
      allowed: ok,
      requiredModule: "EQUIPMENT",
      moduleName: ENTERPRISE_MODULES_MAP.EQUIPMENT.name,
      reason: "Requires Heavy Equipment & Plant clearance.",
    };
  }

  if (req === "FLEET") {
    const ok = userModules.has("FLEET");
    return {
      allowed: ok,
      requiredModule: "FLEET",
      moduleName: ENTERPRISE_MODULES_MAP.FLEET.name,
      reason: "Requires Fleet Logistics clearance.",
    };
  }

  if (req === "PROJECTS") {
    const ok = userModules.has("PROJECTS");
    return {
      allowed: ok,
      requiredModule: "PROJECTS",
      moduleName: ENTERPRISE_MODULES_MAP.PROJECTS.name,
      reason: "Requires Project Delivery & Engineering clearance.",
    };
  }

  if (req === "CONTRACTS") {
    const ok = userModules.has("CONTRACTS");
    return {
      allowed: ok,
      requiredModule: "CONTRACTS",
      moduleName: ENTERPRISE_MODULES_MAP.CONTRACTS.name,
      reason: "Requires Contracts & Commercial clearance.",
    };
  }

  if (req === "DOCUMENTS") {
    const ok = userModules.has("DOCUMENTS");
    return {
      allowed: ok,
      requiredModule: "DOCUMENTS",
      moduleName: ENTERPRISE_MODULES_MAP.DOCUMENTS.name,
      reason: "Requires Document Management clearance.",
    };
  }

  if (req === "HR") {
    const ok = userModules.has("HR");
    return {
      allowed: ok,
      requiredModule: "HR",
      moduleName: ENTERPRISE_MODULES_MAP.HR.name,
      reason: "Requires Human Capital & Payroll clearance.",
    };
  }

  if (req === "HSE") {
    const ok = userModules.has("HSE");
    return {
      allowed: ok,
      requiredModule: "HSE",
      moduleName: ENTERPRISE_MODULES_MAP.HSE.name,
      reason: "Requires Health, Safety & Facilities clearance.",
    };
  }

  if (req === "HSE_OR_FIN") {
    const ok = userModules.has("HSE") || userModules.has("FINANCE");
    return {
      allowed: ok,
      requiredModule: "HSE",
      moduleName: "Fixed Assets & Facilities",
      reason: "Requires Fixed Assets or Facilities clearance.",
    };
  }

  if (req === "AUDIT") {
    const ok = userModules.has("AUDIT");
    return {
      allowed: ok,
      requiredModule: "AUDIT",
      moduleName: ENTERPRISE_MODULES_MAP.AUDIT.name,
      reason: "Requires Internal Audit & Supervision clearance.",
    };
  }

  if (req === "SYSTEM") {
    const isAdmin =
      roleCode === "ROLE_SYS_ADMIN" ||
      roleName.includes("administrator") ||
      Boolean(user.permissions && user.permissions.includes("SYS_SECURITY_GOVERNANCE"));
    return {
      allowed: Boolean(isAdmin),
      requiredModule: "SYSTEM",
      moduleName: ENTERPRISE_MODULES_MAP.SYSTEM.name,
      reason: "Restricted to System Administrators.",
    };
  }

  if (req === "SYSTEM_OR_FINANCE") {
    const ok = userModules.has("SYSTEM") || userModules.has("FINANCE");
    return {
      allowed: ok,
      requiredModule: "FINANCE",
      moduleName: "Statutory Tax & Financial Settings",
      reason: "Requires Tax Management privileges.",
    };
  }

  if (req === "SYSTEM_OR_AUDIT") {
    const ok = userModules.has("SYSTEM") || userModules.has("AUDIT");
    return {
      allowed: ok,
      requiredModule: "AUDIT",
      moduleName: "System Audit Logs",
      reason: "Requires Audit Inspection privileges.",
    };
  }

  if (req === "ICT") {
    const ok = userModules.has("ICT") || userModules.has("SYSTEM");
    return {
      allowed: ok,
      requiredModule: "ICT",
      moduleName: ENTERPRISE_MODULES_MAP.ICT.name,
      reason: "Requires ICT Support & Helpdesk clearance.",
    };
  }

  if (req === "MANAGEMENT_APPROVALS") {
    // Authorized for any director, manager, or accountant role with sign-off duty
    const isApprover =
      userModules.has("SYSTEM") ||
      userModules.has("FINANCE") ||
      userModules.has("PROJECTS") ||
      userModules.has("CONTRACTS") ||
      userModules.has("PROCUREMENT") ||
      userModules.has("HR") ||
      userModules.has("EQP") ||
      roleName.includes("director") ||
      roleName.includes("manager");
    return {
      allowed: isApprover,
      requiredModule: "EXECUTIVE",
      moduleName: "Executive Approvals Hub",
      reason: "Restricted to management approval authorities.",
    };
  }

  if (req === "BUSINESS_INTELLIGENCE") {
    const ok =
      userModules.has("SYSTEM") ||
      userModules.has("FINANCE") ||
      userModules.has("PROJECTS") ||
      userModules.has("CONTRACTS") ||
      userModules.has("AUDIT") ||
      roleName.includes("director") ||
      roleName.includes("manager");
    return {
      allowed: ok,
      requiredModule: "ANALYTICS",
      moduleName: "Business Intelligence",
      reason: "Restricted to executive and financial reporting roles.",
    };
  }

  if (req === "ENTERPRISE_REPORTS") {
    // Any user with operational module privileges can access reports
    const ok = userModules.size > 0;
    return {
      allowed: ok,
      requiredModule: "REPORTS",
      moduleName: "Enterprise Reports",
      reason: "Requires active module membership.",
    };
  }

  return { allowed: true };
}

export interface NavItemDef {
  name: string;
  href: string;
  icon: any;
  badge?: string;
  amharic?: string;
}

export interface NavGroupDef {
  title: string;
  icon: any;
  items: NavItemDef[];
}

/**
 * Filter sidebar navigation groups so that non-admins ONLY see their permitted items.
 * Entire navigation groups are hidden if they contain 0 accessible items.
 */
export function filterNavigationGroups(
  groups: NavGroupDef[],
  user?: UserAuthContext | null
): NavGroupDef[] {
  if (!user) {
    // If no user session, return empty or dashboard only
    return [];
  }

  const roleCode = user.roleCode || "";
  const roleName = (user.role || "").toLowerCase();

  // Root Administrator sees all navigation groups
  if (roleCode === "ROLE_SYS_ADMIN" || roleName.includes("administrator")) {
    return groups;
  }

  const userModules = new Set(getUserPermittedModules(user));

  return groups
    .map((group) => {
      // Filter individual items within the group
      const filteredItems = group.items.filter((item) => {
        const check = canUserAccessRoute(user, item.href);
        return check.allowed;
      });

      // If group has no visible items, it will be dropped
      if (filteredItems.length === 0) {
        return null;
      }

      // Dynamic Title Adjustment for Users with only Document Access under Projects & Contracts
      let adjustedTitle = group.title;
      if (
        group.title === "Projects & Contracts" &&
        !userModules.has("PROJECTS") &&
        !userModules.has("CONTRACTS") &&
        userModules.has("DOCUMENTS")
      ) {
        adjustedTitle = "Document Assets & Verification";
      }

      return {
        ...group,
        title: adjustedTitle,
        items: filteredItems,
      };
    })
    .filter((group): group is NavGroupDef => group !== null);
}

export interface ClientModulePermissions {
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canApprove: boolean;
  isAdmin: boolean;
  roleName: string;
}

/**
 * Synchronous client-side helper to determine CRUD permissions for UI components and action modals.
 * Derived directly from the active session.user object.
 */
export function getClientModulePermissions(
  user?: UserAuthContext | null,
  module: string = "HR"
): ClientModulePermissions {
  const fallback: ClientModulePermissions = {
    canView: false,
    canCreate: false,
    canEdit: false,
    canDelete: false,
    canApprove: false,
    isAdmin: false,
    roleName: "Guest",
  };

  if (!user) return fallback;

  const roleCode = user.roleCode || "";
  const roleName = user.role || "Guest";
  const roleLower = roleName.toLowerCase();

  const isAdmin =
    roleCode === "ROLE_SYS_ADMIN" ||
    roleLower.includes("administrator") ||
    Boolean(user.permissions && user.permissions.includes("SYS_SECURITY_GOVERNANCE"));

  if (isAdmin) {
    return {
      canView: true,
      canCreate: true,
      canEdit: true,
      canDelete: true,
      canApprove: true,
      isAdmin: true,
      roleName,
    };
  }

  const modUpper = module.toUpperCase();
  const userModules = new Set(getUserPermittedModules(user));
  const hasModule = userModules.has(modUpper);

  const userPerms = new Set(user.permissions || []);

  const hasSpecificPerm = (actionKeyword: string) => {
    for (const p of userPerms) {
      if (p.startsWith(`${modUpper}_`) || p.includes(`_${modUpper}_`)) {
        if (p.includes(actionKeyword)) return true;
      }
    }
    return false;
  };

  const isDirectorOrManager =
    roleLower.includes("director") ||
    roleLower.includes("manager") ||
    roleLower.includes("head") ||
    roleLower.includes("lead") ||
    roleLower.includes("supervisor");

  const canView =
    hasModule ||
    hasSpecificPerm("VIEW") ||
    hasSpecificPerm("READ") ||
    hasSpecificPerm("MANAGE");

  const canCreate =
    hasModule &&
    (hasSpecificPerm("CREATE") ||
      hasSpecificPerm("WRITE") ||
      hasSpecificPerm("MANAGE") ||
      hasSpecificPerm("POST") ||
      hasSpecificPerm("RECORD") ||
      isDirectorOrManager ||
      !hasSpecificPerm("VIEW"));

  const canEdit =
    hasModule &&
    (hasSpecificPerm("EDIT") ||
      hasSpecificPerm("UPDATE") ||
      hasSpecificPerm("WRITE") ||
      hasSpecificPerm("MANAGE") ||
      isDirectorOrManager);

  const canDelete =
    hasModule &&
    (hasSpecificPerm("DELETE") ||
      hasSpecificPerm("ADMIN") ||
      (isDirectorOrManager && (hasSpecificPerm("MANAGE") || roleLower.includes("director"))));

  const canApprove =
    hasModule &&
    (hasSpecificPerm("APPROVE") ||
      hasSpecificPerm("AUTHORIZE") ||
      isDirectorOrManager);

  return {
    canView,
    canCreate,
    canEdit,
    canDelete,
    canApprove,
    isAdmin: false,
    roleName,
  };
}


import { prisma } from "./prisma";

export type ProjectTaskPermission =
  | "MATERIAL_REQUESTS"
  | "MATERIAL_TRANSFERS"
  | "PURCHASE_REQUESTS"
  | "EQUIPMENT_REQUESTS"
  | "QUALITY_REPORTS"
  | "SITE_DIARY"
  | "MEASUREMENTS"
  | "SUBCONTRACTORS"
  | "VIEW_FINANCIALS";

export const PROJECT_ROLES = [
  { value: "PROJECT_MANAGER", label: "Project Manager (PM)" },
  { value: "SITE_ENGINEER", label: "Site Resident Engineer" },
  { value: "OFFICE_ENGINEER", label: "Head Office Project Coordinator" },
  { value: "PROJECT_COORDINATOR", label: "Project Coordinator" },
  { value: "STOREKEEPER", label: "Site Storekeeper & Materials Officer" },
  { value: "PROCUREMENT_OFFICER", label: "Project Procurement Officer" },
  { value: "LOGISTICS_OFFICER", label: "Fleet & Equipment Logistics Officer" },
  { value: "QUANTITY_SURVEYOR", label: "Quantity Surveyor / Cost Engineer" },
  { value: "SAFETY_OFFICER", label: "HSE Safety Officer" },
  { value: "QUALITY_ENGINEER", label: "QA/QC Materials Lab Engineer" },
] as const;

export const TASK_PERMISSION_DEFS: {
  key: ProjectTaskPermission;
  field:
    | "canMaterialRequests"
    | "canMaterialTransfers"
    | "canPurchaseRequests"
    | "canEquipmentRequests"
    | "canQualityReports"
    | "canSiteDiary"
    | "canMeasurements"
    | "canSubcontractors"
    | "canViewFinancials";
  label: string;
  amharicLabel: string;
  description: string;
  iconName: string;
}[] = [
  {
    key: "MATERIAL_REQUESTS",
    field: "canMaterialRequests",
    label: "Material Requests",
    amharicLabel: "የጥሬ ዕቃ መጠየቂያ",
    description: "Initiate and track project site material requisitions (MR)",
    iconName: "Package",
  },
  {
    key: "MATERIAL_TRANSFERS",
    field: "canMaterialTransfers",
    label: "Material Transfers",
    amharicLabel: "የዕቃ ማስተላለፊያ",
    description: "Issue and receive inter-project Store Transfer Vouchers (STV / Model 21)",
    iconName: "ArrowLeftRight",
  },
  {
    key: "PURCHASE_REQUESTS",
    field: "canPurchaseRequests",
    label: "Purchase Requests",
    amharicLabel: "የግዥ መጠየቂያ",
    description: "Initiate Purchase Requisitions (PR) and follow up procurement orders",
    iconName: "ShoppingCart",
  },
  {
    key: "EQUIPMENT_REQUESTS",
    field: "canEquipmentRequests",
    label: "Equipment Requests",
    amharicLabel: "የማሽነሪ ሥምሪትና ነዳጅ",
    description: "Request heavy machinery deployment, rental agreements, and fuel allocation",
    iconName: "Truck",
  },
  {
    key: "QUALITY_REPORTS",
    field: "canQualityReports",
    label: "Quality & Lab Tests",
    amharicLabel: "የጥራትና ላብራቶሪ ምርመራ",
    description: "Submit and approve concrete cube tests, soil compaction, and ASTM results",
    iconName: "CheckCircle2",
  },
  {
    key: "SITE_DIARY",
    field: "canSiteDiary",
    label: "Site Daily Diary",
    amharicLabel: "የዕለታዊ ሳይት ማስታወሻ",
    description: "Maintain daily site diaries (Form OF-028), weather, and manpower logs",
    iconName: "ClipboardCheck",
  },
  {
    key: "MEASUREMENTS",
    field: "canMeasurements",
    label: "Joint Measurements & Take-Off",
    amharicLabel: "የጋራ ልኬትና ቴክኦፍ",
    description: "Conduct joint measurement sheets (MS-01) and quantity take-offs",
    iconName: "Scale",
  },
  {
    key: "SUBCONTRACTORS",
    field: "canSubcontractors",
    label: "Subcontractor Supervision",
    amharicLabel: "የንዑስ ተቋራጮች ቁጥጥር",
    description: "Supervise trade contractors, manage site instructions, and review IPC vouchers",
    iconName: "Users",
  },
  {
    key: "VIEW_FINANCIALS",
    field: "canViewFinancials",
    label: "Budget & Financial Visibility",
    amharicLabel: "የበጀትና ወጪ ታይነት",
    description: "Access project budget ceiling, actual costs, BOQ rates, and cost variance",
    iconName: "DollarSign",
  },
];

export interface ProjectAssignmentConfig {
  projectId: string;
  projectRole: string;
  isPrimary?: boolean;
  canMaterialRequests?: boolean;
  canMaterialTransfers?: boolean;
  canPurchaseRequests?: boolean;
  canEquipmentRequests?: boolean;
  canQualityReports?: boolean;
  canSiteDiary?: boolean;
  canMeasurements?: boolean;
  canSubcontractors?: boolean;
  canViewFinancials?: boolean;
  permissions?: string[];
}

export interface UserProjectAccessCheck {
  allowed: boolean;
  isUniversalAdmin: boolean;
  projectRole?: string;
  assignment?: any;
  message?: string;
}

/**
 * Checks whether a user possesses universal administrator access across all projects.
 */
export function isUserUniversalAdmin(user: {
  role?: { name?: string; code?: string | null } | string;
  roleCode?: string;
}): boolean {
  if (!user) return false;
  const roleName =
    typeof user.role === "string" ? user.role : user.role?.name || "";
  const roleCode = user.roleCode || (typeof user.role === "object" ? user.role?.code : "") || "";
  const lower = roleName.toLowerCase();

  return (
    roleCode === "ROLE_SYS_ADMIN" ||
    lower.includes("administrator") ||
    lower.includes("general manager") ||
    lower.includes("managing director") ||
    lower.includes("chief executive")
  );
}

/**
 * Returns the list of project IDs the user has permission to access, optionally filtered
 * by a specific task requirement (e.g. MATERIAL_REQUESTS, PURCHASE_REQUESTS).
 * Returns null if the user is a universal administrator with unrestricted access to all projects.
 */
export async function getUserAccessibleProjectIds(
  userId: string,
  task?: ProjectTaskPermission
): Promise<string[] | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      role: true,
      projectAssignments: {
        where: { isActive: true },
      },
    },
  });

  if (!user || !user.isActive) return [];

  if (isUserUniversalAdmin(user)) {
    return null; // Null signifies unrestricted access to all projects
  }

  let filtered = user.projectAssignments;
  if (task) {
    const taskDef = TASK_PERMISSION_DEFS.find((t) => t.key === task);
    if (taskDef) {
      filtered = filtered.filter((a) => Boolean(a[taskDef.field]));
    }
  }

  return filtered.map((a) => a.projectId);
}

/**
 * Returns list of project objects accessible to the user, optionally filtered by task.
 * If user is universal admin, returns all active projects.
 */
export async function getAccessibleProjectsForUser(
  userId?: string | null,
  task?: ProjectTaskPermission
) {
  if (!userId) {
    return prisma.project.findMany({
      where: { status: "ACTIVE" },
      orderBy: { name: "asc" },
      select: { id: true, code: true, name: true, location: true, status: true },
    });
  }

  const accessibleIds = await getUserAccessibleProjectIds(userId, task);
  if (accessibleIds === null) {
    return prisma.project.findMany({
      where: { status: "ACTIVE" },
      orderBy: { name: "asc" },
      select: { id: true, code: true, name: true, location: true, status: true },
    });
  }

  return prisma.project.findMany({
    where: {
      status: "ACTIVE",
      id: { in: accessibleIds },
    },
    orderBy: { name: "asc" },
    select: { id: true, code: true, name: true, location: true, status: true },
  });
}

/**
 * Validates whether a user can access a specific project, and optionally verifies
 * if they are authorized for a particular task (e.g. MATERIAL_REQUESTS, PURCHASE_REQUESTS).
 */
export async function checkUserProjectAccess(
  userId: string,
  projectId: string,
  requiredTask?: ProjectTaskPermission
): Promise<UserProjectAccessCheck> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      role: true,
      projectAssignments: {
        where: { projectId, isActive: true },
      },
    },
  });

  if (!user || !user.isActive) {
    return {
      allowed: false,
      isUniversalAdmin: false,
      message: "Unauthorized: User account not found or inactive.",
    };
  }

  // 1. Universal Administrator bypass
  if (isUserUniversalAdmin(user)) {
    return {
      allowed: true,
      isUniversalAdmin: true,
      projectRole: "ENTERPRISE_ADMINISTRATOR",
    };
  }

  // 2. Check project assignment
  const assignment = user.projectAssignments[0];
  if (!assignment) {
    return {
      allowed: false,
      isUniversalAdmin: false,
      message: `Access Restricted: You are not assigned to this project. Contact an administrator to assign you to this project.`,
    };
  }

  // 3. Task-specific permission check if requested
  if (requiredTask) {
    const taskDef = TASK_PERMISSION_DEFS.find((t) => t.key === requiredTask);
    if (taskDef) {
      const fieldVal = Boolean(assignment[taskDef.field]);
      if (!fieldVal) {
        return {
          allowed: false,
          isUniversalAdmin: false,
          projectRole: assignment.projectRole,
          assignment,
          message: `Operation Restricted: Your assignment on this project does not include authorization for '${taskDef.label}'. Contact an administrator to adjust your project responsibilities.`,
        };
      }
    }
  }

  return {
    allowed: true,
    isUniversalAdmin: false,
    projectRole: assignment.projectRole,
    assignment,
  };
}

/**
 * Server action guard: Verifies project and task access, throwing or returning error response.
 */
export async function requireProjectTaskAccess(
  userId: string,
  projectId: string,
  task: ProjectTaskPermission
): Promise<{ allowed: boolean; message?: string }> {
  const check = await checkUserProjectAccess(userId, projectId, task);
  if (!check.allowed) {
    return {
      allowed: false,
      message: check.message || "Operation restricted for this project.",
    };
  }
  return { allowed: true };
}

import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import type { UserDocumentPermissions, UserModulePermissions } from "@/types/permissions";
export type { UserDocumentPermissions, UserModulePermissions } from "@/types/permissions";

/**
 * Retrieve comprehensive document management permissions for a specific user.
 * Document capabilities are derived from assigned Role permissions, eliminating
 * the requirement for Admin or Super-Admin (SA) accounts.
 */
export async function getUserDocumentPermissions(
  userId?: string | null
): Promise<UserDocumentPermissions> {
  const fallback: UserDocumentPermissions = {
    canView: false,
    canCreate: false,
    canEdit: false,
    canToggleStatus: false,
    canDelete: false,
    canApprove: false,
    canExport: false,
    canIssuePads: false,
    canVoidPads: false,
    roleName: "Guest",
    username: "anonymous",
    grantedPermissions: [],
  };

  if (!userId) return fallback;

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        role: {
          include: {
            permissions: true,
          },
        },
      },
    });

    if (!user || !user.isActive) {
      return fallback;
    }

    const permNames = new Set(user.role.permissions.map((p) => p.name));
    const isAdmin =
      user.role.code === "ROLE_SYS_ADMIN" ||
      user.role.name.toLowerCase().includes("administrator");

    return {
      canView: isAdmin || permNames.has("DOC_VIEW"),
      canCreate: isAdmin || permNames.has("DOC_CREATE"),
      canEdit: isAdmin || permNames.has("DOC_EDIT"),
      canToggleStatus: isAdmin || permNames.has("DOC_STATUS"),
      canDelete: isAdmin || permNames.has("DOC_DELETE"),
      canApprove: isAdmin || permNames.has("DOC_APPROVE"),
      canExport: isAdmin || permNames.has("DOC_EXPORT"),
      canIssuePads: isAdmin || permNames.has("PADS_ISSUE") || permNames.has("DOC_CREATE"),
      canVoidPads: isAdmin || permNames.has("PADS_VOID"),
      roleName: user.role.name,
      username: user.username,
      grantedPermissions: Array.from(permNames),
    };
  } catch (error) {
    console.error("Failed to load user document permissions:", error);
    return fallback;
  }
}

/**
 * Server action guard: Verifies that the authenticated user possesses the specific
 * document permission, without requiring Admin or SA status.
 */
export async function requireDocumentPermission(
  userId: string,
  permissionName: string
): Promise<{ allowed: boolean; roleName?: string; message?: string }> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        role: {
          include: {
            permissions: true,
          },
        },
      },
    });

    if (!user || !user.isActive) {
      return {
        allowed: false,
        message: "Unauthorized: User account is inactive or not found.",
      };
    }

    const isAdmin =
      user.role.code === "ROLE_SYS_ADMIN" ||
      user.role.name.toLowerCase().includes("administrator");

    const hasExplicitPerm = user.role.permissions.some(
      (p) => p.name === permissionName
    );

    if (isAdmin || hasExplicitPerm) {
      return { allowed: true, roleName: user.role.name };
    }

    return {
      allowed: false,
      roleName: user.role.name,
      message: `Permission Denied: Your assigned role (${user.role.name}) lacks '${permissionName}' permission to perform this document operation. Contact your department supervisor to grant this permission.`,
    };
  } catch (error: any) {
    console.error("Error evaluating document permission:", error);
    return {
      allowed: false,
      message: error?.message || "Failed to verify user permissions.",
    };
  }
}

/**
 * Server action guard: Verifies that the authenticated user possesses the specific
 * project permission (e.g. PMO_ASSIGN_PROJECT, PMO_CREATE_PROJECT), without requiring
 * hardcoded superadmin checks.
 */
export async function requireProjectPermission(
  userId?: string | null,
  permissionName: string = "PMO_ASSIGN_PROJECT"
): Promise<{ allowed: boolean; roleName?: string; username?: string; message?: string }> {
  if (!userId) {
    return {
      allowed: true,
      roleName: "System",
      username: "system",
    };
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        role: {
          include: {
            permissions: true,
          },
        },
      },
    });

    if (!user || !user.isActive) {
      return {
        allowed: false,
        message: "Unauthorized: User account is inactive or not found.",
      };
    }

    const isAdmin =
      user.role.code === "ROLE_SYS_ADMIN" ||
      user.role.name.toLowerCase().includes("administrator");

    const hasExplicitPerm = user.role.permissions.some(
      (p) =>
        p.name === permissionName ||
        (permissionName === "PMO_ASSIGN_PROJECT" &&
          (p.name === "PMO_CREATE_PROJECT" || p.name === "SYS_SECURITY_GOVERNANCE"))
    );

    if (isAdmin || hasExplicitPerm) {
      return {
        allowed: true,
        roleName: user.role.name,
        username: user.username,
      };
    }

    return {
      allowed: false,
      roleName: user.role.name,
      username: user.username,
      message: `Permission Denied: Your assigned role (${user.role.name}) lacks '${permissionName}' permission to assign or reassign project personnel. Contact an administrator to grant this permission.`,
    };
  } catch (error: any) {
    console.error("Error evaluating project permission:", error);
    return {
      allowed: false,
      message: error?.message || "Failed to verify user project permissions.",
    };
  }
}

/**
 * Universal Server Action Guard:
 * Verifies that the authenticated session user possesses the required CRUD clearance
 * (CREATE, READ/VIEW, UPDATE/EDIT, DELETE, APPROVE) for the specified enterprise module.
 */
export async function requireModulePermission(
  userId?: string | null,
  module: string = "HR",
  action: "CREATE" | "READ" | "UPDATE" | "DELETE" | "APPROVE" | "VIEW" | "EDIT" | "WRITE" = "READ",
  specificPermissionName?: string
): Promise<{ allowed: boolean; roleName?: string; username?: string; message?: string; userId?: string }> {
  try {
    let resolvedUserId = userId;
    if (!resolvedUserId) {
      try {
        const session = await getServerSession(authOptions);
        resolvedUserId = (session?.user as any)?.id;
      } catch {
        // Non-request context (e.g. background job or test script)
      }
    }

    if (!resolvedUserId) {
      // If run in development/script context with no session, allow admin fallback
      if (process.env.NODE_ENV !== "production") {
        const adminUser = await prisma.user.findFirst({
          where: { role: { name: { in: ["ADMIN", "Super Admin", "Finance Director"] } } },
        });
        if (adminUser) {
          return { allowed: true, roleName: "ADMIN", username: adminUser.username, userId: adminUser.id };
        }
      }
      return {
        allowed: false,
        message: "Unauthorized: Active authenticated session required to execute this operation.",
      };
    }

    const user = await prisma.user.findUnique({
      where: { id: resolvedUserId },
      include: {
        role: {
          include: {
            permissions: true,
          },
        },
      },
    });

    if (!user || !user.isActive) {
      return {
        allowed: false,
        message: "Unauthorized: User account is inactive, disabled, or not found.",
      };
    }

    const roleName = user.role.name;
    const roleCode = user.role.code || "";
    const roleLower = roleName.toLowerCase();

    // 1. Root System Administrators have universal clearance
    if (
      roleCode === "ROLE_SYS_ADMIN" ||
      roleLower.includes("administrator") ||
      user.role.permissions.some((p) => p.name === "SYS_SECURITY_GOVERNANCE")
    ) {
      return {
        allowed: true,
        roleName,
        username: user.username,
        userId: user.id,
      };
    }

    // 2. Specific Permission Name Check (e.g. HRM_MANAGE_PERSONNEL, DOC_DELETE)
    if (specificPermissionName) {
      const hasSpecific = user.role.permissions.some(
        (p) => p.name === specificPermissionName
      );
      if (hasSpecific) {
        return {
          allowed: true,
          roleName,
          username: user.username,
          userId: user.id,
        };
      }
    }

    // 3. Module-Level CRUD Action Resolution
    const modUpper = module.toUpperCase();
    const normalizedAction =
      action === "VIEW" ? "READ" : action === "EDIT" || action === "WRITE" ? "UPDATE" : action;

    const rolePerms = user.role.permissions.filter(
      (p) => p.module.toUpperCase() === modUpper || p.module === "GENERAL"
    );

    const isManagerOrDirector =
      roleLower.includes("director") ||
      roleLower.includes("manager") ||
      roleLower.includes("head") ||
      roleLower.includes("lead");

    let allowed = false;

    if (normalizedAction === "READ") {
      allowed =
        rolePerms.length > 0 ||
        user.role.permissions.some((p) => p.name.startsWith(`${modUpper}_`));
    } else if (normalizedAction === "CREATE") {
      allowed = rolePerms.some((p) => {
        const act = p.action.toUpperCase();
        return (
          act === "WRITE" ||
          act === "CREATE" ||
          act === "ADMIN" ||
          p.name.includes("CREATE") ||
          p.name.includes("MANAGE") ||
          p.name.includes("POST") ||
          p.name.includes("RECORD")
        );
      });
    } else if (normalizedAction === "UPDATE") {
      allowed = rolePerms.some((p) => {
        const act = p.action.toUpperCase();
        return (
          act === "WRITE" ||
          act === "UPDATE" ||
          act === "ADMIN" ||
          p.name.includes("EDIT") ||
          p.name.includes("MANAGE") ||
          p.name.includes("UPDATE")
        );
      });
    } else if (normalizedAction === "DELETE") {
      allowed =
        rolePerms.some((p) => {
          const act = p.action.toUpperCase();
          return (
            act === "DELETE" ||
            act === "ADMIN" ||
            p.name.includes("DELETE") ||
            (act === "WRITE" && isManagerOrDirector && p.name.includes("MANAGE"))
          );
        }) || (isManagerOrDirector && rolePerms.some((p) => p.action === "WRITE"));
    } else if (normalizedAction === "APPROVE") {
      allowed =
        rolePerms.some((p) => {
          const act = p.action.toUpperCase();
          return (
            act === "APPROVE" ||
            act === "ADMIN" ||
            p.name.includes("APPROVE") ||
            p.name.includes("AUTHORIZE")
          );
        }) || isManagerOrDirector;
    }

    if (allowed) {
      return {
        allowed: true,
        roleName,
        username: user.username,
        userId: user.id,
      };
    }

    return {
      allowed: false,
      roleName,
      username: user.username,
      message: `Permission Denied: Your assigned role (${roleName}) lacks '${action}' authorization for the ${module} module. Please contact an enterprise administrator.`,
    };
  } catch (error: any) {
    console.error("Error evaluating module permission:", error);
    return {
      allowed: false,
      message: error?.message || "Failed to verify user permissions.",
    };
  }
}

/**
 * Retrieve comprehensive module permissions for a specific user.
 */
export async function getUserModulePermissions(
  userId?: string | null,
  module: string = "HR"
): Promise<UserModulePermissions> {
  const fallback: UserModulePermissions = {
    canView: false,
    canCreate: false,
    canEdit: false,
    canDelete: false,
    canApprove: false,
    canExport: false,
    roleName: "Guest",
    roleCode: "GUEST",
    username: "anonymous",
    grantedPermissions: [],
  };

  if (!userId) return fallback;

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        role: {
          include: {
            permissions: true,
          },
        },
      },
    });

    if (!user || !user.isActive) return fallback;

    const permNames = new Set(user.role.permissions.map((p) => p.name));
    const roleName = user.role.name;
    const roleCode = user.role.code || "";
    const roleLower = roleName.toLowerCase();

    const isAdmin =
      roleCode === "ROLE_SYS_ADMIN" ||
      roleLower.includes("administrator") ||
      permNames.has("SYS_SECURITY_GOVERNANCE");

    if (isAdmin) {
      return {
        canView: true,
        canCreate: true,
        canEdit: true,
        canDelete: true,
        canApprove: true,
        canExport: true,
        roleName,
        roleCode: roleCode || "ROLE_SYS_ADMIN",
        username: user.username,
        grantedPermissions: Array.from(permNames),
      };
    }

    const modUpper = module.toUpperCase();
    const modPerms = user.role.permissions.filter(
      (p) => p.module.toUpperCase() === modUpper || p.module === "GENERAL"
    );

    const isManagerOrDirector =
      roleLower.includes("director") ||
      roleLower.includes("manager") ||
      roleLower.includes("head") ||
      roleLower.includes("lead");

    const canView =
      modPerms.length > 0 ||
      user.role.permissions.some((p) => p.name.startsWith(`${modUpper}_`));

    const canCreate = modPerms.some((p) => {
      const act = p.action.toUpperCase();
      return (
        act === "WRITE" ||
        act === "CREATE" ||
        act === "ADMIN" ||
        p.name.includes("CREATE") ||
        p.name.includes("MANAGE") ||
        p.name.includes("POST") ||
        p.name.includes("RECORD")
      );
    });

    const canEdit = modPerms.some((p) => {
      const act = p.action.toUpperCase();
      return (
        act === "WRITE" ||
        act === "UPDATE" ||
        act === "ADMIN" ||
        p.name.includes("EDIT") ||
        p.name.includes("MANAGE") ||
        p.name.includes("UPDATE")
      );
    });

    const canDelete =
      modPerms.some((p) => {
        const act = p.action.toUpperCase();
        return (
          act === "DELETE" ||
          act === "ADMIN" ||
          p.name.includes("DELETE") ||
          (act === "WRITE" && isManagerOrDirector && p.name.includes("MANAGE"))
        );
      }) || (isManagerOrDirector && modPerms.some((p) => p.action === "WRITE"));

    const canApprove =
      modPerms.some((p) => {
        const act = p.action.toUpperCase();
        return (
          act === "APPROVE" ||
          act === "ADMIN" ||
          p.name.includes("APPROVE") ||
          p.name.includes("AUTHORIZE")
        );
      }) || isManagerOrDirector;

    const canExport = modPerms.some((p) => {
      const act = p.action.toUpperCase();
      return act === "EXPORT" || act === "ADMIN";
    });

    return {
      canView,
      canCreate,
      canEdit,
      canDelete,
      canApprove,
      canExport,
      roleName,
      roleCode,
      username: user.username,
      grantedPermissions: Array.from(permNames),
    };
  } catch (error) {
    console.error("Failed to load user module permissions:", error);
    return fallback;
  }
}

/**
 * Retrieve permissions for the currently logged in session user.
 */
export async function getCurrentUserPermissions(
  module: string = "HR"
): Promise<UserModulePermissions> {
  const session = await getServerSession(authOptions);
  return getUserModulePermissions((session?.user as any)?.id, module);
}

export interface PayrollRolePermissions {
  canView: boolean;
  canPrepare: boolean;
  canEdit: boolean;
  canApprove: boolean;
  canDelete: boolean;
  canPostGL: boolean;
  canExport: boolean;
  roleName: string;
  roleCode: string;
  username: string;
  userId?: string;
}

/**
 * Role-Based Payroll Authorization Resolver.
 * Maps HR & Finance role permissions (`HRM_CALCULATE_PAYROLL`, `HRM_APPROVE_PAYROLL`,
 * `HRM_VIEW_PERSONNEL`, `HRM_MANAGE_PERSONNEL`, `FIN_PROCESS_PAYROLL`, `FIN_APPROVE_PAYROLL`,
 * `FIN_POST_JOURNAL`, `FIN_VIEW_STATEMENTS`, `FIN_VIEW_LEDGER`, `FIN_TAX_REMITTANCE`)
 * to clean View, Prepare/Edit, Approve, Delete, GL-Post, and Export capabilities.
 */
export async function getPayrollPermissions(
  userId?: string | null
): Promise<PayrollRolePermissions> {
  const fallback: PayrollRolePermissions = {
    canView: false,
    canPrepare: false,
    canEdit: false,
    canApprove: false,
    canDelete: false,
    canPostGL: false,
    canExport: false,
    roleName: "Guest",
    roleCode: "",
    username: "anonymous",
  };

  if (!userId) return fallback;

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        role: {
          include: { permissions: true },
        },
      },
    });

    if (!user || !user.isActive) return fallback;

    const permNames = new Set(user.role.permissions.map((p) => p.name));
    const roleName = user.role.name;
    const roleCode = user.role.code || "";
    const roleLower = roleName.toLowerCase();

    const isAdmin =
      roleCode === "ROLE_SYS_ADMIN" ||
      roleLower.includes("administrator") ||
      permNames.has("SYS_SECURITY_GOVERNANCE");

    if (isAdmin) {
      return {
        canView: true,
        canPrepare: true,
        canEdit: true,
        canApprove: true,
        canDelete: true,
        canPostGL: true,
        canExport: true,
        roleName,
        roleCode: roleCode || "ROLE_SYS_ADMIN",
        username: user.username,
        userId: user.id,
      };
    }

    const canEdit =
      permNames.has("HRM_CALCULATE_PAYROLL") ||
      permNames.has("FIN_PROCESS_PAYROLL") ||
      permNames.has("HRM_MANAGE_PERSONNEL") ||
      user.role.permissions.some(
        (p) =>
          p.module.toUpperCase() === "HR" &&
          ["WRITE", "CREATE", "UPDATE", "ADMIN"].includes(p.action.toUpperCase())
      );

    const canApprove =
      permNames.has("HRM_APPROVE_PAYROLL") ||
      permNames.has("FIN_APPROVE_PAYROLL") ||
      permNames.has("FIN_AUTHORIZE_PAYMENT") ||
      user.role.permissions.some(
        (p) =>
          p.module.toUpperCase() === "HR" &&
          ["APPROVE", "ADMIN"].includes(p.action.toUpperCase()) &&
          p.name.includes("PAYROLL")
      );

    const canPostGL =
      permNames.has("FIN_POST_JOURNAL") ||
      permNames.has("FIN_APPROVE_JOURNAL") ||
      permNames.has("HRM_APPROVE_PAYROLL") ||
      permNames.has("FIN_APPROVE_PAYROLL");

    const canDelete =
      canEdit &&
      (permNames.has("HRM_CALCULATE_PAYROLL") ||
        permNames.has("HRM_MANAGE_PERSONNEL") ||
        permNames.has("FIN_PROCESS_PAYROLL") ||
        roleLower.includes("director") ||
        roleLower.includes("manager"));

    const canView =
      canEdit ||
      canApprove ||
      canPostGL ||
      permNames.has("HRM_VIEW_PERSONNEL") ||
      permNames.has("HRM_VIEW_PAYROLL") ||
      permNames.has("FIN_VIEW_STATEMENTS") ||
      permNames.has("FIN_VIEW_LEDGER") ||
      permNames.has("FIN_TAX_REMITTANCE") ||
      user.role.permissions.some((p) => p.module.toUpperCase() === "HR");

    const canExport =
      canView &&
      (canEdit ||
        canApprove ||
        permNames.has("FIN_TAX_REMITTANCE") ||
        permNames.has("FIN_VIEW_STATEMENTS") ||
        permNames.has("FIN_VIEW_LEDGER") ||
        user.role.permissions.some((p) => p.action.toUpperCase() === "EXPORT"));

    return {
      canView,
      canPrepare: canEdit,
      canEdit,
      canApprove,
      canDelete,
      canPostGL,
      canExport,
      roleName,
      roleCode,
      username: user.username,
      userId: user.id,
    };
  } catch (error) {
    console.error("Failed to resolve payroll permissions:", error);
    return fallback;
  }
}

export async function requirePayrollPermission(
  action: "VIEW" | "EDIT" | "APPROVE" | "DELETE" | "POST_GL"
): Promise<{
  allowed: boolean;
  message?: string;
  roleName?: string;
  username?: string;
  userId?: string;
}> {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id as string | undefined;
  if (!userId) {
    return { allowed: false, message: "Authentication required." };
  }

  const perms = await getPayrollPermissions(userId);
  const ok =
    action === "VIEW"
      ? perms.canView
      : action === "EDIT"
      ? perms.canEdit
      : action === "APPROVE"
      ? perms.canApprove
      : action === "DELETE"
      ? perms.canDelete
      : perms.canPostGL;

  if (!ok) {
    return {
      allowed: false,
      message: `Permission denied: Your role "${perms.roleName}" has view/restricted access and does not have Payroll ${action} authorization.`,
      roleName: perms.roleName,
      username: perms.username,
      userId: perms.userId,
    };
  }

  return {
    allowed: true,
    roleName: perms.roleName,
    username: perms.username,
    userId: perms.userId,
  };
}



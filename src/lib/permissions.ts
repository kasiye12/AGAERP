import { prisma } from "@/lib/prisma";

export interface UserDocumentPermissions {
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canToggleStatus: boolean;
  canDelete: boolean;
  canApprove: boolean;
  canExport: boolean;
  canIssuePads: boolean;
  canVoidPads: boolean;
  roleName: string;
  username: string;
  grantedPermissions: string[];
}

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

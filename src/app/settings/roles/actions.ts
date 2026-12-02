"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  CANONICAL_PERMISSIONS,
  CANONICAL_ROLES,
} from "@/lib/rbac-defaults";

/**
 * Get current session user for security audit attribution
 */
async function getAuditActor() {
  try {
    const session = await getServerSession(authOptions);
    return {
      userId: session?.user ? (session.user as any).id : null,
      username: session?.user ? (session.user as any).username || session.user.name : "System",
    };
  } catch {
    return { userId: null, username: "System" };
  }
}

async function requireRoleAdminAccess(): Promise<{
  allowed: boolean;
  userId: string | null;
  username: string;
  message?: string;
}> {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return {
      allowed: false,
      userId: null,
      username: "anonymous",
      message: "Authentication required to manage roles and permissions.",
    };
  }

  const sessionUser = session.user as any;
  const userId = sessionUser.id || null;
  const dbUser = userId
    ? await prisma.user.findUnique({
        where: { id: userId },
        include: { role: { include: { permissions: true } } },
      })
    : null;

  const roleCode = dbUser?.role?.code || sessionUser.roleCode || "";
  const roleName = (dbUser?.role?.name || sessionUser.role || "").toLowerCase();
  const permNames = new Set((dbUser?.role?.permissions || []).map((p) => p.name));

  const isAdmin =
    roleCode === "ROLE_SYS_ADMIN" ||
    roleName.includes("administrator") ||
    permNames.has("SYS_SECURITY_GOVERNANCE") ||
    permNames.has("ROLE_UPDATE") ||
    permNames.has("ROLE_CREATE");

  if (!isAdmin) {
    return {
      allowed: false,
      userId,
      username: dbUser?.username || sessionUser.username || "unknown",
      message: "Access Denied: System Security & RBAC Governance privileges are required.",
    };
  }

  return {
    allowed: true,
    userId,
    username: dbUser?.username || sessionUser.username || "admin",
  };
}

/**
 * 1. Toggle an individual permission for a role
 */
export async function toggleRolePermission(
  roleId: string,
  permissionId: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const actor = await requireRoleAdminAccess();
    if (!actor.allowed) {
      return { success: false, message: actor.message };
    }

    const role = await prisma.role.findUnique({
      where: { id: roleId },
      include: { permissions: true },
    });

    if (!role) {
      return { success: false, message: "Role not found." };
    }

    if (role.isProtected && role.code === "ROLE_SYS_ADMIN") {
      return {
        success: false,
        message: "System Administrator root privileges cannot be altered.",
      };
    }

    const permission = await prisma.permission.findUnique({
      where: { id: permissionId },
    });

    if (!permission) {
      return { success: false, message: "Permission not found." };
    }

    const hasPermission = role.permissions.some((p) => p.id === permissionId);

    if (hasPermission) {
      await prisma.role.update({
        where: { id: roleId },
        data: {
          permissions: {
            disconnect: { id: permissionId },
          },
        },
      });
    } else {
      await prisma.role.update({
        where: { id: roleId },
        data: {
          permissions: {
            connect: { id: permissionId },
          },
        },
      });
    }

    // Write immutable audit log
    await prisma.auditLog.create({
      data: {
        action: hasPermission ? "REVOKE_PERMISSION" : "GRANT_PERMISSION",
        entity: "Role",
        entityId: roleId,
        userId: actor.userId,
        changes: {
          operator: actor.username,
          roleName: role.name,
          roleCode: role.code,
          permissionName: permission.name,
          permissionCode: permission.code,
          module: permission.module,
          action: hasPermission ? "REVOKED" : "GRANTED",
        },
      },
    });

    revalidatePath("/settings/roles");
    return { success: true };
  } catch (error: any) {
    return {
      success: false,
      message: error?.message || "Failed to update role permission.",
    };
  }
}

/**
 * 2. Bulk Grant or Revoke all permissions in a module for a role
 */
export async function batchToggleModulePermissions(
  roleId: string,
  moduleKey: string,
  grant: boolean
): Promise<{ success: boolean; message?: string }> {
  try {
    const actor = await requireRoleAdminAccess();
    if (!actor.allowed) {
      return { success: false, message: actor.message };
    }

    const role = await prisma.role.findUnique({
      where: { id: roleId },
      include: { permissions: true },
    });

    if (!role) {
      return { success: false, message: "Role not found." };
    }

    if (role.isProtected && role.code === "ROLE_SYS_ADMIN") {
      return {
        success: false,
        message: "System Administrator root permissions are immutable.",
      };
    }

    const modulePermissions = await prisma.permission.findMany({
      where: { module: moduleKey },
    });

    if (modulePermissions.length === 0) {
      return { success: false, message: `No permissions found for module ${moduleKey}.` };
    }

    if (grant) {
      // Connect all in module
      await prisma.role.update({
        where: { id: roleId },
        data: {
          permissions: {
            connect: modulePermissions.map((p) => ({ id: p.id })),
          },
        },
      });
    } else {
      // Disconnect all in module
      await prisma.role.update({
        where: { id: roleId },
        data: {
          permissions: {
            disconnect: modulePermissions.map((p) => ({ id: p.id })),
          },
        },
      });
    }

    await prisma.auditLog.create({
      data: {
        action: grant ? "BATCH_GRANT_MODULE" : "BATCH_REVOKE_MODULE",
        entity: "Role",
        entityId: roleId,
        userId: actor.userId,
        changes: {
          operator: actor.username,
          roleName: role.name,
          roleCode: role.code,
          module: moduleKey,
          affectedCount: modulePermissions.length,
          operation: grant ? "ALL_GRANTED" : "ALL_REVOKED",
        },
      },
    });

    revalidatePath("/settings/roles");
    return {
      success: true,
      message: `${grant ? "Granted" : "Revoked"} all ${modulePermissions.length} permissions in ${moduleKey}.`,
    };
  } catch (error: any) {
    return {
      success: false,
      message: error?.message || "Failed to batch update module permissions.",
    };
  }
}

/**
 * 3. Create a new Enterprise Role
 */
export async function createEnterpriseRole(payload: {
  name: string;
  code?: string;
  description?: string;
  category?: string;
  financialLimit?: number | null;
  permissionIds?: string[];
}): Promise<{ success: boolean; message?: string; roleId?: string }> {
  try {
    const { name, description, category = "OPERATIONAL", financialLimit, permissionIds = [] } = payload;

    if (!name || !name.trim()) {
      return { success: false, message: "Role name is required." };
    }

    const trimmedName = name.trim();
    const roleCode =
      payload.code?.trim() ||
      `ROLE_${trimmedName
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "_")
        .replace(/_+/g, "_")}`;

    // Check uniqueness
    const existing = await prisma.role.findFirst({
      where: {
        OR: [{ name: trimmedName }, { code: roleCode }],
      },
    });

    if (existing) {
      return {
        success: false,
        message: `A role with name "${trimmedName}" or code "${roleCode}" already exists.`,
      };
    }

    const auth = await requireRoleAdminAccess();
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }
    const actor = auth;

    const role = await prisma.role.create({
      data: {
        name: trimmedName,
        code: roleCode,
        description: description?.trim() || null,
        category: category,
        financialLimit: financialLimit !== undefined ? financialLimit : null,
        isProtected: false,
        permissions: {
          connect: permissionIds.map((id) => ({ id })),
        },
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE_ROLE",
        entity: "Role",
        entityId: role.id,
        userId: actor.userId,
        changes: {
          operator: actor.username,
          name: role.name,
          code: role.code,
          category: role.category,
          financialLimit: role.financialLimit,
          permissionCount: permissionIds.length,
        },
      },
    });

    revalidatePath("/settings/roles");
    return { success: true, message: `Role "${role.name}" created successfully.`, roleId: role.id };
  } catch (error: any) {
    return {
      success: false,
      message: error?.message || "Failed to create role.",
    };
  }
}

/**
 * FormData compatible wrapper for standard HTML form submissions
 */
export async function createRole(formData: FormData): Promise<void> {
  const name = formData.get("name") as string;
  const code = (formData.get("code") as string) || undefined;
  const description = (formData.get("description") as string) || undefined;
  const category = (formData.get("category") as string) || "OPERATIONAL";
  const limitStr = formData.get("financialLimit") as string;
  const financialLimit = limitStr && !isNaN(Number(limitStr)) ? Number(limitStr) : null;
  const permissionIds = formData.getAll("permissions") as string[];

  const res = await createEnterpriseRole({
    name,
    code,
    description,
    category,
    financialLimit,
    permissionIds,
  });

  if (!res.success) {
    throw new Error(res.message);
  }

  redirect("/settings/roles");
}

/**
 * 4. Update Enterprise Role metadata (Name, Description, Category, Financial Limit)
 */
export async function updateEnterpriseRole(
  roleId: string,
  payload: {
    name: string;
    code?: string;
    description?: string;
    category?: string;
    financialLimit?: number | null;
  }
): Promise<{ success: boolean; message?: string }> {
  try {
    const role = await prisma.role.findUnique({
      where: { id: roleId },
    });

    if (!role) {
      return { success: false, message: "Role not found." };
    }

    const trimmedName = payload.name.trim();

    // Check name collision
    if (trimmedName !== role.name) {
      const nameCollision = await prisma.role.findUnique({
        where: { name: trimmedName },
      });
      if (nameCollision) {
        return { success: false, message: `Role name "${trimmedName}" is already taken.` };
      }
    }

    const auth = await requireRoleAdminAccess();
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }
    const actor = auth;

    const updated = await prisma.role.update({
      where: { id: roleId },
      data: {
        name: trimmedName,
        code: role.isProtected ? role.code : payload.code?.trim() || role.code,
        description: payload.description !== undefined ? payload.description.trim() || null : role.description,
        category: payload.category || role.category,
        financialLimit:
          payload.financialLimit !== undefined ? payload.financialLimit : role.financialLimit,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_ROLE",
        entity: "Role",
        entityId: roleId,
        userId: actor.userId,
        changes: {
          operator: actor.username,
          previous: {
            name: role.name,
            code: role.code,
            category: role.category,
            financialLimit: role.financialLimit,
          },
          updated: {
            name: updated.name,
            code: updated.code,
            category: updated.category,
            financialLimit: updated.financialLimit,
          },
        },
      },
    });

    revalidatePath("/settings/roles");
    return { success: true, message: `Role "${updated.name}" updated successfully.` };
  } catch (error: any) {
    return {
      success: false,
      message: error?.message || "Failed to update role.",
    };
  }
}

/**
 * 5. Clone an existing role with all permissions copied
 */
export async function cloneRole(
  sourceRoleId: string,
  newName: string,
  newCode?: string,
  newDescription?: string
): Promise<{ success: boolean; message?: string; roleId?: string }> {
  try {
    const sourceRole = await prisma.role.findUnique({
      where: { id: sourceRoleId },
      include: { permissions: true },
    });

    if (!sourceRole) {
      return { success: false, message: "Source role not found." };
    }

    const trimmedName = newName.trim();
    if (!trimmedName) {
      return { success: false, message: "Target role name is required." };
    }

    const generatedCode =
      newCode?.trim() ||
      `ROLE_${trimmedName
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "_")
        .replace(/_+/g, "_")}`;

    const existing = await prisma.role.findFirst({
      where: {
        OR: [{ name: trimmedName }, { code: generatedCode }],
      },
    });

    if (existing) {
      return {
        success: false,
        message: `A role with name "${trimmedName}" or code "${generatedCode}" already exists.`,
      };
    }

    const auth = await requireRoleAdminAccess();
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }
    const actor = auth;

    const cloned = await prisma.role.create({
      data: {
        name: trimmedName,
        code: generatedCode,
        category: sourceRole.category,
        financialLimit: sourceRole.financialLimit,
        isProtected: false,
        description:
          newDescription?.trim() ||
          `Cloned from "${sourceRole.name}". ${sourceRole.description || ""}`.trim(),
        permissions: {
          connect: sourceRole.permissions.map((p) => ({ id: p.id })),
        },
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CLONE_ROLE",
        entity: "Role",
        entityId: cloned.id,
        userId: actor.userId,
        changes: {
          operator: actor.username,
          sourceRole: sourceRole.name,
          sourceCode: sourceRole.code,
          clonedName: cloned.name,
          clonedCode: cloned.code,
          copiedPermissionsCount: sourceRole.permissions.length,
        },
      },
    });

    revalidatePath("/settings/roles");
    return {
      success: true,
      message: `Role successfully cloned as "${cloned.name}" with ${sourceRole.permissions.length} permissions.`,
      roleId: cloned.id,
    };
  } catch (error: any) {
    return {
      success: false,
      message: error?.message || "Failed to clone role.",
    };
  }
}

/**
 * 6. Delete a custom role
 */
export async function deleteRole(
  roleId: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const role = await prisma.role.findUnique({
      where: { id: roleId },
      include: { _count: { select: { users: true } } },
    });

    if (!role) {
      return { success: false, message: "Role not found." };
    }

    if (role.isProtected || role.name === "System Administrator" || role.code === "ROLE_SYS_ADMIN") {
      return {
        success: false,
        message: `Cannot delete protected enterprise role "${role.name}".`,
      };
    }

    if (role._count.users > 0) {
      return {
        success: false,
        message: `Cannot delete role with ${role._count.users} active assigned user(s). Reassign them first.`,
      };
    }

    const auth = await requireRoleAdminAccess();
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }
    const actor = auth;

    await prisma.role.delete({
      where: { id: roleId },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_ROLE",
        entity: "Role",
        entityId: roleId,
        userId: actor.userId,
        changes: {
          operator: actor.username,
          deletedRoleName: role.name,
          deletedRoleCode: role.code,
        },
      },
    });

    revalidatePath("/settings/roles");
    return { success: true, message: `Role "${role.name}" was permanently removed.` };
  } catch (error: any) {
    return {
      success: false,
      message: error?.message || "Failed to delete role.",
    };
  }
}

/**
 * 7. Assign or reassign a user's role
 */
export async function assignUserRole(
  userId: string,
  targetRoleId: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { role: true },
    });

    if (!user) {
      return { success: false, message: "User not found." };
    }

    const targetRole = await prisma.role.findUnique({
      where: { id: targetRoleId },
    });

    if (!targetRole) {
      return { success: false, message: "Target role not found." };
    }

    if (user.roleId === targetRoleId) {
      return { success: true, message: `User already holds the role "${targetRole.name}".` };
    }

    const auth = await requireRoleAdminAccess();
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }
    const actor = auth;
    const previousRoleName = user.role.name;

    await prisma.user.update({
      where: { id: userId },
      data: { roleId: targetRoleId },
    });

    await prisma.auditLog.create({
      data: {
        action: "ASSIGN_USER_ROLE",
        entity: "User",
        entityId: userId,
        userId: actor.userId,
        changes: {
          operator: actor.username,
          username: user.username,
          fullName: `${user.firstName} ${user.lastName}`,
          previousRole: previousRoleName,
          newRole: targetRole.name,
          newRoleCode: targetRole.code,
        },
      },
    });

    revalidatePath("/settings/roles");
    return {
      success: true,
      message: `Assigned user ${user.username} to "${targetRole.name}".`,
    };
  } catch (error: any) {
    return {
      success: false,
      message: error?.message || "Failed to assign user role.",
    };
  }
}

/**
 * 8. Reset and realign the system with canonical Enterprise RBAC defaults
 */
export async function resetEnterpriseDefaultRoles(): Promise<{
  success: boolean;
  message?: string;
}> {
  try {
    const auth = await requireRoleAdminAccess();
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }
    const actor = auth;

    // 1. Ensure all 60 permissions are seeded
    const permMap = new Map<string, string>();
    for (const p of CANONICAL_PERMISSIONS) {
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
      permMap.set(p.name, perm.id);
    }

    // 2. Ensure all 15 canonical roles are seeded and mapped
    for (const r of CANONICAL_ROLES) {
      const connectPerms = r.permissions
        .map((pName) => {
          const id = permMap.get(pName);
          return id ? { id } : null;
        })
        .filter((item): item is { id: string } => item !== null);

      let existing = await prisma.role.findFirst({
        where: {
          OR: [{ name: r.name }, { code: r.code }],
        },
      });

      if (existing) {
        await prisma.role.update({
          where: { id: existing.id },
          data: {
            name: r.name,
            code: r.code,
            category: r.category,
            financialLimit: r.financialLimit,
            isProtected: r.isProtected,
            description: r.description,
            permissions: {
              set: connectPerms,
            },
          },
        });
      } else {
        await prisma.role.create({
          data: {
            name: r.name,
            code: r.code,
            category: r.category,
            financialLimit: r.financialLimit,
            isProtected: r.isProtected,
            description: r.description,
            permissions: {
              connect: connectPerms,
            },
          },
        });
      }
    }

    // Ensure System Administrator is tied to admin
    const sysAdminRole = await prisma.role.findFirst({
      where: { OR: [{ code: "ROLE_SYS_ADMIN" }, { name: "System Administrator" }] },
    });
    if (sysAdminRole) {
      await prisma.user.updateMany({
        where: { username: "admin" },
        data: { roleId: sysAdminRole.id },
      });
    }

    await prisma.auditLog.create({
      data: {
        action: "RESET_RBAC_DEFAULTS",
        entity: "SystemSecurity",
        userId: actor.userId,
        changes: {
          operator: actor.username,
          status: "SUCCESS",
          rolesSynchronized: CANONICAL_ROLES.length,
          permissionsSynchronized: CANONICAL_PERMISSIONS.length,
        },
      },
    });

    revalidatePath("/settings/roles");
    return {
      success: true,
      message: `Successfully synchronized all 15 canonical roles and ${CANONICAL_PERMISSIONS.length} enterprise permissions.`,
    };
  } catch (error: any) {
    return {
      success: false,
      message: error?.message || "Failed to reset enterprise roles.",
    };
  }
}

/**
 * 9. Create a new Enterprise Permission
 */
export async function createEnterprisePermission(payload: {
  name: string;
  code?: string;
  module: string;
  action: string;
  description?: string;
  isSensitive?: boolean;
}): Promise<{ success: boolean; message?: string; permissionId?: string }> {
  try {
    const { name, module, action = "READ", description, isSensitive = false } = payload;
    if (!name || !name.trim()) {
      return { success: false, message: "Permission name is required." };
    }
    if (!module || !module.trim()) {
      return { success: false, message: "Functional module is required." };
    }

    const trimmedName = name
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_]/g, "_")
      .replace(/_+/g, "_");

    const code =
      payload.code?.trim().toUpperCase() ||
      `AUTH-${module.slice(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

    // Check duplicate
    const existing = await prisma.permission.findFirst({
      where: {
        OR: [{ name: trimmedName }, { code: code }],
      },
    });

    if (existing) {
      return {
        success: false,
        message: `A permission with name "${trimmedName}" or code "${code}" already exists.`,
      };
    }

    const auth = await requireRoleAdminAccess();
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }
    const actor = auth;

    const permission = await prisma.permission.create({
      data: {
        name: trimmedName,
        code: code,
        module: module.trim().toUpperCase(),
        action: action.trim().toUpperCase(),
        description: description?.trim() || null,
        isSensitive: !!isSensitive,
      },
    });

    // Auto-grant to System Administrator
    const sysAdminRole = await prisma.role.findFirst({
      where: { OR: [{ code: "ROLE_SYS_ADMIN" }, { name: "System Administrator" }] },
    });
    if (sysAdminRole) {
      await prisma.role.update({
        where: { id: sysAdminRole.id },
        data: {
          permissions: {
            connect: { id: permission.id },
          },
        },
      });
    }

    await prisma.auditLog.create({
      data: {
        action: "CREATE_PERMISSION",
        entity: "Permission",
        entityId: permission.id,
        userId: actor.userId,
        changes: {
          operator: actor.username,
          name: permission.name,
          code: permission.code,
          module: permission.module,
          action: permission.action,
          isSensitive: permission.isSensitive,
        },
      },
    });

    revalidatePath("/settings/roles");
    return {
      success: true,
      message: `Permission "${permission.name}" created successfully.`,
      permissionId: permission.id,
    };
  } catch (error: any) {
    return {
      success: false,
      message: error?.message || "Failed to create permission.",
    };
  }
}

/**
 * 10. Update an existing Enterprise Permission
 */
export async function updateEnterprisePermission(
  permissionId: string,
  payload: {
    name: string;
    code?: string;
    module?: string;
    action?: string;
    description?: string;
    isSensitive?: boolean;
  }
): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await prisma.permission.findUnique({
      where: { id: permissionId },
    });

    if (!perm) {
      return { success: false, message: "Permission not found." };
    }

    const trimmedName = payload.name
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_]/g, "_")
      .replace(/_+/g, "_");

    if (trimmedName !== perm.name) {
      const collision = await prisma.permission.findUnique({
        where: { name: trimmedName },
      });
      if (collision) {
        return { success: false, message: `Permission name "${trimmedName}" is already taken.` };
      }
    }

    const auth = await requireRoleAdminAccess();
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }
    const actor = auth;

    const updated = await prisma.permission.update({
      where: { id: permissionId },
      data: {
        name: trimmedName,
        code: payload.code?.trim().toUpperCase() || perm.code,
        module: payload.module ? payload.module.trim().toUpperCase() : perm.module,
        action: payload.action ? payload.action.trim().toUpperCase() : perm.action,
        description: payload.description !== undefined ? payload.description.trim() || null : perm.description,
        isSensitive: payload.isSensitive !== undefined ? payload.isSensitive : perm.isSensitive,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_PERMISSION",
        entity: "Permission",
        entityId: permissionId,
        userId: actor.userId,
        changes: {
          operator: actor.username,
          previous: {
            name: perm.name,
            code: perm.code,
            module: perm.module,
            action: perm.action,
            isSensitive: perm.isSensitive,
          },
          updated: {
            name: updated.name,
            code: updated.code,
            module: updated.module,
            action: updated.action,
            isSensitive: updated.isSensitive,
          },
        },
      },
    });

    revalidatePath("/settings/roles");
    return {
      success: true,
      message: `Permission "${updated.name}" updated successfully.`,
    };
  } catch (error: any) {
    return {
      success: false,
      message: error?.message || "Failed to update permission.",
    };
  }
}

/**
 * 11. Delete an Enterprise Permission
 */
export async function deleteEnterprisePermission(
  permissionId: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await prisma.permission.findUnique({
      where: { id: permissionId },
      include: {
        roles: { select: { id: true, name: true, isProtected: true } },
      },
    });

    if (!perm) {
      return { success: false, message: "Permission not found." };
    }

    const isSystemAdminRoot = [
      "SYS_SECURITY_GOVERNANCE",
      "SYS_AUDIT_LOG_VIEW",
      "ROLE_VIEW",
      "ROLE_CREATE",
      "ROLE_UPDATE",
      "ROLE_DELETE",
    ].includes(perm.name);

    if (isSystemAdminRoot) {
      return {
        success: false,
        message: `Cannot delete protected core security permission "${perm.name}".`,
      };
    }

    const auth = await requireRoleAdminAccess();
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }
    const actor = auth;

    // Disconnect from all roles first
    await prisma.permission.update({
      where: { id: permissionId },
      data: {
        roles: { set: [] },
      },
    });

    // Delete permission
    await prisma.permission.delete({
      where: { id: permissionId },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_PERMISSION",
        entity: "Permission",
        entityId: permissionId,
        userId: actor.userId,
        changes: {
          operator: actor.username,
          deletedPermissionName: perm.name,
          deletedPermissionCode: perm.code,
          module: perm.module,
          action: perm.action,
          unlinkedRoleCount: perm.roles.length,
        },
      },
    });

    revalidatePath("/settings/roles");
    return {
      success: true,
      message: `Permission "${perm.name}" was permanently removed and unlinked from ${perm.roles.length} role(s).`,
    };
  } catch (error: any) {
    return {
      success: false,
      message: error?.message || "Failed to delete permission.",
    };
  }
}

/**
 * 8. Update Role Approval Privileges & Delegation of Authority Ceiling
 */
export async function updateRoleApprovalPrivileges(
  roleId: string,
  data: {
    approvalLevel: number;
    canApprove: boolean;
    canReject: boolean;
    canRequestRevision: boolean;
    canDelegate: boolean;
    canEscalate: boolean;
    departmentScope: string;
    financialLimit: number | null;
  }
): Promise<{ success: boolean; message?: string }> {
  try {
    const role = await prisma.role.findUnique({ where: { id: roleId } });
    if (!role) {
      return { success: false, message: "Role not found." };
    }

    const auth = await requireRoleAdminAccess();
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }
    const actor = auth;

    const updated = await prisma.role.update({
      where: { id: roleId },
      data: {
        approvalLevel: Math.max(1, Math.min(5, data.approvalLevel)),
        canApprove: data.canApprove,
        canReject: data.canReject,
        canRequestRevision: data.canRequestRevision,
        canDelegate: data.canDelegate,
        canEscalate: data.canEscalate,
        departmentScope: data.departmentScope || "ALL",
        financialLimit: data.financialLimit,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_APPROVAL_PRIVILEGES",
        entity: "Role",
        entityId: roleId,
        userId: actor.userId,
        changes: {
          operator: actor.username,
          roleName: updated.name,
          roleCode: updated.code,
          approvalLevel: updated.approvalLevel,
          canApprove: updated.canApprove,
          canReject: updated.canReject,
          canRequestRevision: updated.canRequestRevision,
          canDelegate: updated.canDelegate,
          canEscalate: updated.canEscalate,
          departmentScope: updated.departmentScope,
          financialLimit: updated.financialLimit,
        },
      },
    });

    revalidatePath("/settings/roles");
    revalidatePath("/approvals");
    return {
      success: true,
      message: `Approval privileges & DoA ceiling updated for ${updated.name}.`,
    };
  } catch (error: any) {
    return {
      success: false,
      message: error?.message || "Failed to update role approval privileges.",
    };
  }
}

/**
 * 9. Update an Approval Workflow Step
 */
export async function updateWorkflowStep(
  stepId: string,
  data: {
    stepName: string;
    requiredRoleCode: string;
    approvalLevel: number;
    minAmount?: number | null;
    maxAmount?: number | null;
    allowRevision: boolean;
    allowDelegation: boolean;
    isMandatory: boolean;
  }
): Promise<{ success: boolean; message?: string }> {
  try {
    const step = await prisma.approvalWorkflowStep.findUnique({
      where: { id: stepId },
      include: { workflow: true },
    });
    if (!step) {
      return { success: false, message: "Workflow step not found." };
    }

    const auth = await requireRoleAdminAccess();
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }
    const actor = auth;

    await prisma.approvalWorkflowStep.update({
      where: { id: stepId },
      data: {
        stepName: data.stepName,
        requiredRoleCode: data.requiredRoleCode,
        approvalLevel: data.approvalLevel,
        minAmount: data.minAmount ?? 0,
        maxAmount: data.maxAmount,
        allowRevision: data.allowRevision,
        allowDelegation: data.allowDelegation,
        isMandatory: data.isMandatory,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_WORKFLOW_STEP",
        entity: "ApprovalWorkflowStep",
        entityId: stepId,
        userId: actor.userId,
        changes: {
          operator: actor.username,
          workflowCode: step.workflow.code,
          stepNumber: step.stepNumber,
          stepName: data.stepName,
          requiredRoleCode: data.requiredRoleCode,
          approvalLevel: data.approvalLevel,
          minAmount: data.minAmount,
          maxAmount: data.maxAmount,
        },
      },
    });

    revalidatePath("/settings/roles");
    revalidatePath("/approvals");
    return {
      success: true,
      message: `Step ${step.stepNumber} of ${step.workflow.title} was successfully updated.`,
    };
  } catch (error: any) {
    return {
      success: false,
      message: error?.message || "Failed to update workflow step.",
    };
  }
}

/**
 * 10. Create Delegation of Authority (DoA)
 */
export async function createApprovalDelegation(data: {
  workflowId?: string | null;
  delegatorRole: string;
  assigneeRole: string;
  reason: string;
  startDate: string;
  endDate: string;
  maxAmount?: number | null;
}): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireRoleAdminAccess();
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }
    const actor = auth;

    const delegation = await prisma.approvalDelegation.create({
      data: {
        workflowId: data.workflowId || null,
        delegatorId: actor.userId || "system",
        delegatorRole: data.delegatorRole,
        assigneeId: "assigned-proxy",
        assigneeRole: data.assigneeRole,
        reason: data.reason,
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate),
        maxAmount: data.maxAmount || null,
        status: "ACTIVE",
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELEGATE_AUTHORITY",
        entity: "ApprovalDelegation",
        entityId: delegation.id,
        userId: actor.userId,
        changes: {
          operator: actor.username,
          delegatorRole: data.delegatorRole,
          assigneeRole: data.assigneeRole,
          reason: data.reason,
          maxAmount: data.maxAmount,
          validUntil: data.endDate,
        },
      },
    });

    revalidatePath("/settings/roles");
    revalidatePath("/approvals");
    return {
      success: true,
      message: `Delegation of authority granted from ${data.delegatorRole} to ${data.assigneeRole}.`,
    };
  } catch (error: any) {
    return {
      success: false,
      message: error?.message || "Failed to create delegation of authority.",
    };
  }
}

/**
 * 11. Revoke Delegation of Authority
 */
export async function revokeApprovalDelegation(
  delegationId: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireRoleAdminAccess();
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }
    const actor = auth;

    const delegation = await prisma.approvalDelegation.update({
      where: { id: delegationId },
      data: { status: "REVOKED" },
    });

    await prisma.auditLog.create({
      data: {
        action: "REVOKE_DELEGATION",
        entity: "ApprovalDelegation",
        entityId: delegationId,
        userId: actor.userId,
        changes: {
          operator: actor.username,
          delegatorRole: delegation.delegatorRole,
          assigneeRole: delegation.assigneeRole,
          status: "REVOKED",
        },
      },
    });

    revalidatePath("/settings/roles");
    revalidatePath("/approvals");
    return {
      success: true,
      message: "Delegation of authority was revoked successfully.",
    };
  } catch (error: any) {
    return {
      success: false,
      message: error?.message || "Failed to revoke delegation.",
    };
  }
}



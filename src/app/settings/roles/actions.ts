"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function toggleRolePermission(
  roleId: string,
  permissionId: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const role = await prisma.role.findUnique({
      where: { id: roleId },
      include: { permissions: true },
    });

    if (!role) {
      return { success: false, message: "Role not found." };
    }

    if (role.name === "Admin" || role.name === "System Administrator") {
      return {
        success: false,
        message: "System Administrator permissions cannot be modified.",
      };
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

    // Log to Audit trail
    await prisma.auditLog.create({
      data: {
        action: hasPermission ? "REVOKE_PERMISSION" : "GRANT_PERMISSION",
        entity: "Role",
        entityId: roleId,
        changes: {
          roleName: role.name,
          permissionId,
          newStatus: !hasPermission,
        },
      },
    });

    revalidatePath("/settings/roles");
    return { success: true };
  } catch (error: any) {
    return {
      success: false,
      message: error?.message || "Failed to update permission.",
    };
  }
}

export async function createRole(formData: FormData): Promise<void> {
  const name = formData.get("name") as string;
  const description = (formData.get("description") as string) || null;
  const permissionIds = formData.getAll("permissions") as string[];

  if (!name || !name.trim()) {
    throw new Error("Role name is required.");
  }

  const existing = await prisma.role.findUnique({
    where: { name: name.trim() },
  });

  if (existing) {
    throw new Error(`A role with name "${name}" already exists.`);
  }

  const role = await prisma.role.create({
    data: {
      name: name.trim(),
      description: description ? description.trim() : null,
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
      changes: {
        name: role.name,
        description: role.description,
        permissionCount: permissionIds.length,
      },
    },
  });

  revalidatePath("/settings/roles");
  redirect("/settings/roles");
}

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

    const protectedRoles = ["Admin", "System Administrator", "ProjectManager", "Finance"];
    if (protectedRoles.includes(role.name)) {
      return {
        success: false,
        message: `Cannot delete protected system role "${role.name}".`,
      };
    }

    if (role._count.users > 0) {
      return {
        success: false,
        message: `Cannot delete role with ${role._count.users} active assigned user(s). Reassign them first.`,
      };
    }

    await prisma.role.delete({
      where: { id: roleId },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_ROLE",
        entity: "Role",
        entityId: roleId,
        changes: { deletedRoleName: role.name },
      },
    });

    revalidatePath("/settings/roles");
    return { success: true };
  } catch (error: any) {
    return {
      success: false,
      message: error?.message || "Failed to delete role.",
    };
  }
}

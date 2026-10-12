"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { requireProjectPermission } from "@/lib/permissions";
import bcrypt from "bcryptjs";

export async function createERPUser(formData: FormData) {
  try {
    const username = (formData.get("username") as string)?.trim().toLowerCase();
    const password = formData.get("password") as string;
    const firstName = (formData.get("firstName") as string)?.trim();
    const lastName = (formData.get("lastName") as string)?.trim();
    const email = (formData.get("email") as string)?.trim() || null;
    const roleId = formData.get("roleId") as string;
    const jobTitle = (formData.get("jobTitle") as string)?.trim() || null;
    const department = (formData.get("department") as string)?.trim() || null;
    const phoneNumber = (formData.get("phoneNumber") as string)?.trim() || null;
    const staffId = (formData.get("staffId") as string)?.trim() || null;
    const approvalLimitStr = formData.get("approvalLimit") as string;
    const approvalLimit = approvalLimitStr ? parseFloat(approvalLimitStr) : 0;
    const notes = (formData.get("notes") as string)?.trim() || null;

    if (!username || !password || !firstName || !lastName || !roleId) {
      return { success: false, error: "Please fill in all required fields (Username, Password, Name, Role)." };
    }

    if (password.length < 6) {
      return { success: false, error: "Password must be at least 6 characters long." };
    }

    // Check username uniqueness
    const existingUser = await prisma.user.findUnique({
      where: { username },
    });
    if (existingUser) {
      return { success: false, error: `Username '${username}' is already in use.` };
    }

    // Check email uniqueness if provided
    if (email) {
      const existingEmail = await prisma.user.findUnique({
        where: { email },
      });
      if (existingEmail) {
        return { success: false, error: `Email address '${email}' is already registered to another user.` };
      }
    }

    // Verify role exists
    const role = await prisma.role.findUnique({
      where: { id: roleId },
    });
    if (!role) {
      return { success: false, error: "Selected system role does not exist." };
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const newUser = await prisma.user.create({
      data: {
        username,
        passwordHash,
        firstName,
        lastName,
        email,
        jobTitle,
        department,
        phoneNumber,
        staffId,
        approvalLimit,
        notes,
        roleId,
        isActive: true,
      },
    });

    // Record Audit Log
    await prisma.auditLog.create({
      data: {
        action: "CREATE",
        entity: "User",
        entityId: newUser.id,
        changes: {
          username: newUser.username,
          fullName: `${newUser.firstName} ${newUser.lastName}`,
          role: role.name,
          department: newUser.department,
          jobTitle: newUser.jobTitle,
          approvalLimit: newUser.approvalLimit,
        },
      },
    });

    revalidatePath("/settings/users");
    revalidatePath("/settings");
    revalidatePath("/hr/users");
    return { success: true, user: newUser };
  } catch (error: any) {
    console.error("createERPUser error:", error);
    return { success: false, error: error.message || "Failed to create user account." };
  }
}

export async function updateERPUser(formData: FormData) {
  try {
    const id = formData.get("id") as string;
    const firstName = (formData.get("firstName") as string)?.trim();
    const lastName = (formData.get("lastName") as string)?.trim();
    const email = (formData.get("email") as string)?.trim() || null;
    const roleId = formData.get("roleId") as string;
    const jobTitle = (formData.get("jobTitle") as string)?.trim() || null;
    const department = (formData.get("department") as string)?.trim() || null;
    const phoneNumber = (formData.get("phoneNumber") as string)?.trim() || null;
    const staffId = (formData.get("staffId") as string)?.trim() || null;
    const approvalLimitStr = formData.get("approvalLimit") as string;
    const approvalLimit = approvalLimitStr ? parseFloat(approvalLimitStr) : 0;
    const notes = (formData.get("notes") as string)?.trim() || null;
    const isActiveStr = formData.get("isActive") as string;
    const isActive = isActiveStr === "true" || isActiveStr === "on";

    if (!id || !firstName || !lastName || !roleId) {
      return { success: false, error: "Missing required fields." };
    }

    const existingUser = await prisma.user.findUnique({
      where: { id },
      include: { role: true },
    });
    if (!existingUser) {
      return { success: false, error: "User account not found." };
    }

    // Root admin protection
    if (existingUser.username === "admin" && !isActive) {
      return { success: false, error: "The primary 'admin' account cannot be disabled." };
    }

    // Check email collision
    if (email && email !== existingUser.email) {
      const collision = await prisma.user.findUnique({
        where: { email },
      });
      if (collision && collision.id !== id) {
        return { success: false, error: `Email '${email}' is already used by another account.` };
      }
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: {
        firstName,
        lastName,
        email,
        roleId,
        jobTitle,
        department,
        phoneNumber,
        staffId,
        approvalLimit,
        notes,
        isActive,
      },
    });

    // Record Audit Log
    await prisma.auditLog.create({
      data: {
        action: "UPDATE",
        entity: "User",
        entityId: id,
        changes: {
          username: existingUser.username,
          updatedFields: {
            fullName: `${firstName} ${lastName}`,
            email,
            jobTitle,
            department,
            roleId,
            approvalLimit,
            isActive,
          },
        },
      },
    });

    revalidatePath("/settings/users");
    revalidatePath("/settings");
    return { success: true, user: updatedUser };
  } catch (error: any) {
    console.error("updateERPUser error:", error);
    return { success: false, error: error.message || "Failed to update user account." };
  }
}

export async function toggleERPUserStatus(userId: string) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });
    if (!user) {
      return { success: false, error: "User not found." };
    }

    if (user.username === "admin") {
      return { success: false, error: "Root administrator account cannot be deactivated." };
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: { isActive: !user.isActive },
    });

    await prisma.auditLog.create({
      data: {
        action: updated.isActive ? "ACTIVATE_USER" : "SUSPEND_USER",
        entity: "User",
        entityId: userId,
        changes: {
          username: user.username,
          previousStatus: user.isActive,
          newStatus: updated.isActive,
        },
      },
    });

    revalidatePath("/settings/users");
    return { success: true, isActive: updated.isActive };
  } catch (error: any) {
    console.error("toggleERPUserStatus error:", error);
    return { success: false, error: error.message || "Failed to toggle user status." };
  }
}

export async function resetERPUserPassword(userId: string, newPassword: string) {
  try {
    if (!newPassword || newPassword.length < 6) {
      return { success: false, error: "Password must be at least 6 characters long." };
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });
    if (!user) {
      return { success: false, error: "User not found." };
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);

    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });

    await prisma.auditLog.create({
      data: {
        action: "PASSWORD_RESET",
        entity: "User",
        entityId: userId,
        changes: {
          username: user.username,
          resetAt: new Date().toISOString(),
        },
      },
    });

    revalidatePath("/settings/users");
    return { success: true };
  } catch (error: any) {
    console.error("resetERPUserPassword error:", error);
    return { success: false, error: error.message || "Failed to reset password." };
  }
}

export async function deleteERPUser(userId: string) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });
    if (!user) {
      return { success: false, error: "User not found." };
    }

    if (user.username === "admin") {
      return { success: false, error: "Root administrator account cannot be deleted." };
    }

    // Check if user has associated transactions or audit records
    const auditCount = await prisma.auditLog.count({ where: { userId } });
    const prCount = await prisma.purchaseRequisition.count({ where: { requestedById: userId } });
    const mrCount = await prisma.materialRequest.count({ where: { requestorId: userId } });

    if (auditCount > 0 || prCount > 0 || mrCount > 0) {
      // Soft-delete / deactivate to preserve historical ledger and audit integrity
      await prisma.user.update({
        where: { id: userId },
        data: { isActive: false, notes: `${user.notes || ""} [Deactivated due to historical transaction references]` },
      });

      await prisma.auditLog.create({
        data: {
          action: "SOFT_DELETE_USER",
          entity: "User",
          entityId: userId,
          changes: { username: user.username, reason: "Preserved transaction integrity" },
        },
      });

      revalidatePath("/settings/users");
      return { success: true, message: "User has historical records and was safely deactivated instead of deleted." };
    }

    await prisma.user.delete({
      where: { id: userId },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE",
        entity: "User",
        entityId: userId,
        changes: { username: user.username },
      },
    });

    revalidatePath("/settings/users");
    return { success: true, message: "User deleted successfully." };
  } catch (error: any) {
    console.error("deleteERPUser error:", error);
    return { success: false, error: error.message || "Failed to delete user." };
  }
}

export async function assignUserProjects(
  userId: string,
  projectIds: string[]
): Promise<{ success: boolean; message?: string; error?: string }> {
  try {
    if (!userId) {
      return { success: false, error: "User ID is required." };
    }

    let actorId: string | null = null;
    let actorUsername = "System";
    try {
      const session = await getServerSession(authOptions);
      if (session?.user) {
        actorId = (session.user as any).id;
        actorUsername = (session.user as any).username || session.user.name;
        const permCheck = await requireProjectPermission(actorId, "PMO_ASSIGN_PROJECT");
        if (!permCheck.allowed) {
          return {
            success: false,
            error: permCheck.message || "Permission Denied: Missing PMO_ASSIGN_PROJECT permission.",
          };
        }
      }
    } catch {
      // In headless or direct execution without active HTTP request store, fallback gracefully
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, firstName: true, lastName: true, username: true },
    });

    if (!user) {
      return { success: false, error: "User not found." };
    }

    // Unassign projects currently managed by this user that are not in projectIds
    await prisma.project.updateMany({
      where: {
        managerId: userId,
        id: { notIn: projectIds },
      },
      data: {
        managerId: null,
      },
    });

    // Assign projects in projectIds to this user
    if (projectIds.length > 0) {
      await prisma.project.updateMany({
        where: {
          id: { in: projectIds },
        },
        data: {
          managerId: userId,
        },
      });
    }

    await prisma.auditLog.create({
      data: {
        userId: actorId,
        action: "ASSIGN_USER_PROJECTS",
        entity: "User",
        entityId: userId,
        changes: {
          assignedBy: actorUsername,
          userName: `${user.firstName} ${user.lastName}`,
          assignedProjectIds: projectIds,
        },
      },
    });

    revalidatePath("/settings/users");
    revalidatePath("/projects");

    return {
      success: true,
      message: `Assigned ${projectIds.length} project(s) to ${user.firstName} ${user.lastName}.`,
    };
  } catch (error: any) {
    console.error("assignUserProjects error:", error);
    return {
      success: false,
      error: error.message || "Failed to update assigned projects.",
    };
  }
}


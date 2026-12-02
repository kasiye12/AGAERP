"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { requireProjectPermission } from "@/lib/permissions";
import { ProjectAssignmentConfig } from "@/lib/projectAccess";
import bcrypt from "bcryptjs";

async function requireUserAdminAccess(): Promise<{
  allowed: boolean;
  userId: string | null;
  username: string;
  error?: string;
}> {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return {
      allowed: false,
      userId: null,
      username: "anonymous",
      error: "Authentication required to manage user accounts.",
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
    permNames.has("SYS_USER_MANAGE");

  if (!isAdmin) {
    return {
      allowed: false,
      userId,
      username: dbUser?.username || sessionUser.username || "unknown",
      error: "Access Denied: Only authorized Administrators may manage user accounts.",
    };
  }

  return {
    allowed: true,
    userId,
    username: dbUser?.username || sessionUser.username || "admin",
  };
}

export async function createERPUser(formData: FormData) {
  try {
    const auth = await requireUserAdminAccess();
    if (!auth.allowed) {
      return { success: false, error: auth.error };
    }
    const employeeMode = (formData.get("employeeMode") as string) || "existing";
    const employeeId = (formData.get("employeeId") as string)?.trim() || null;
    let staffId = (formData.get("staffId") as string)?.trim() || null;
    let firstName = (formData.get("firstName") as string)?.trim();
    let lastName = (formData.get("lastName") as string)?.trim();
    let department = (formData.get("department") as string)?.trim() || null;
    let jobTitle = (formData.get("jobTitle") as string)?.trim() || null;
    const username = (formData.get("username") as string)?.trim().toLowerCase();
    const password = formData.get("password") as string;
    const email = (formData.get("email") as string)?.trim() || null;
    const roleId = formData.get("roleId") as string;
    const phoneNumber = (formData.get("phoneNumber") as string)?.trim() || null;
    const approvalLimitStr = formData.get("approvalLimit") as string;
    const approvalLimit = approvalLimitStr ? parseFloat(approvalLimitStr) : 0;
    const basicSalaryStr = formData.get("basicSalary") as string;
    const basicSalary = basicSalaryStr ? parseFloat(basicSalaryStr) : 25000;
    const employmentType = (formData.get("employmentType") as string)?.trim() || "PERMANENT";
    const notes = (formData.get("notes") as string)?.trim() || null;

    if (!username || !password || !roleId) {
      return { success: false, error: "Please fill in all required user fields (Username, Password, Role)." };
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

    // STEP 1: RESOLVE OR REGISTER HR EMPLOYEE RECORD
    let targetEmployee = null;

    // Check by employeeId if provided from selection
    if (employeeId) {
      targetEmployee = await prisma.employee.findUnique({
        where: { id: employeeId },
      });
    }

    // Check by employeeCode / staffId
    if (!targetEmployee && staffId) {
      targetEmployee = await prisma.employee.findUnique({
        where: { employeeCode: staffId },
      });
    }

    // Check by exact first & last name match
    if (!targetEmployee && firstName && lastName) {
      targetEmployee = await prisma.employee.findFirst({
        where: {
          firstName: { equals: firstName },
          lastName: { equals: lastName },
        },
      });
    }

    if (targetEmployee) {
      // Prevent duplicate user registrations for the same employee
      const dupUser = await prisma.user.findFirst({
        where: { staffId: targetEmployee.employeeCode },
      });
      if (dupUser) {
        return {
          success: false,
          error: `Employee '${targetEmployee.firstName} ${targetEmployee.lastName}' (${targetEmployee.employeeCode}) is already linked to user account @${dupUser.username}. A single employee cannot have duplicate user accounts.`,
        };
      }

      // Synchronize details with the master HR employee record
      firstName = targetEmployee.firstName;
      lastName = targetEmployee.lastName;
      staffId = targetEmployee.employeeCode;
      if (!department) department = targetEmployee.department;
      if (!jobTitle) jobTitle = targetEmployee.position;
    } else {
      // Employee is NOT registered yet -> Register in HR Employee List first!
      if (!firstName || !lastName) {
        return { success: false, error: "First Name and Last Name are required to register an employee record." };
      }

      const generatedCode = staffId || `EMP-TNT-${Math.floor(100 + Math.random() * 900)}`;
      targetEmployee = await prisma.employee.create({
        data: {
          employeeCode: generatedCode,
          firstName,
          lastName,
          department: department || "Operations",
          position: jobTitle || "Staff Specialist",
          basicSalary,
          hireDate: new Date(),
          status: "ACTIVE",
          employmentType,
          location: "TNT Head Office - Addis Ababa",
        },
      });
      staffId = targetEmployee.employeeCode;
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

    // Record Audit Log with full employee integration trace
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
          linkedEmployeeCode: targetEmployee.employeeCode,
          isNewEmployeeRegistered: !employeeId,
        },
      },
    });

    revalidatePath("/settings/users");
    revalidatePath("/settings");
    revalidatePath("/hr/users");
    revalidatePath("/hr/directory");
    revalidatePath("/hr");
    return { success: true, user: newUser, employee: targetEmployee };
  } catch (error: any) {
    console.error("createERPUser error:", error);
    return { success: false, error: error.message || "Failed to create user account." };
  }
}

export async function updateERPUser(formData: FormData) {
  try {
    const auth = await requireUserAdminAccess();
    if (!auth.allowed) {
      return { success: false, error: auth.error };
    }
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
    const auth = await requireUserAdminAccess();
    if (!auth.allowed) {
      return { success: false, error: auth.error };
    }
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
    const auth = await requireUserAdminAccess();
    if (!auth.allowed) {
      return { success: false, error: auth.error };
    }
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
    const auth = await requireUserAdminAccess();
    if (!auth.allowed) {
      return { success: false, error: auth.error };
    }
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

/**
 * Retrieves the user's current project assignment configurations with granular task flags.
 */
export async function getUserProjectAssignmentConfigs(userId: string) {
  try {
    if (!userId) return { success: false, error: "User ID is required." };

    const assignments = await prisma.projectAssignment.findMany({
      where: { userId },
      include: {
        project: {
          select: {
            id: true,
            code: true,
            name: true,
            status: true,
            location: true,
          },
        },
      },
      orderBy: [{ isPrimary: "desc" }, { assignedAt: "asc" }],
    });

    return {
      success: true,
      assignments: assignments.map((a) => ({
        id: a.id,
        projectId: a.projectId,
        projectCode: a.project.code,
        projectName: a.project.name,
        projectStatus: a.project.status,
        projectLocation: a.project.location,
        projectRole: a.projectRole,
        isPrimary: a.isPrimary,
        canMaterialRequests: a.canMaterialRequests,
        canMaterialTransfers: a.canMaterialTransfers,
        canPurchaseRequests: a.canPurchaseRequests,
        canEquipmentRequests: a.canEquipmentRequests,
        canQualityReports: a.canQualityReports,
        canSiteDiary: a.canSiteDiary,
        canMeasurements: a.canMeasurements,
        canSubcontractors: a.canSubcontractors,
        canViewFinancials: a.canViewFinancials,
      })),
    };
  } catch (error: any) {
    console.error("getUserProjectAssignmentConfigs error:", error);
    return { success: false, error: error.message || "Failed to load project assignments." };
  }
}

/**
 * Assigns one or multiple projects to a user with project-specific roles and task permissions.
 */
export async function assignUserProjectsWithPermissions(
  userId: string,
  assignments: ProjectAssignmentConfig[]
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

    const targetProjectIds = assignments.map((a) => a.projectId);

    // Run atomically in a transaction
    await prisma.$transaction(async (tx) => {
      // 1. Remove assignments that were unselected
      await tx.projectAssignment.deleteMany({
        where: {
          userId,
          projectId: { notIn: targetProjectIds },
        },
      });

      // 2. Unassign managerId on projects previously managed by this user that are not in target
      await tx.project.updateMany({
        where: {
          managerId: userId,
          id: { notIn: targetProjectIds },
        },
        data: {
          managerId: null,
        },
      });

      // 3. Upsert each project assignment with its specific role and task permissions
      for (const a of assignments) {
        await tx.projectAssignment.upsert({
          where: {
            userId_projectId: {
              userId,
              projectId: a.projectId,
            },
          },
          update: {
            projectRole: a.projectRole || "PROJECT_COORDINATOR",
            isPrimary: Boolean(a.isPrimary),
            canMaterialRequests: a.canMaterialRequests !== false,
            canMaterialTransfers: Boolean(a.canMaterialTransfers),
            canPurchaseRequests: a.canPurchaseRequests !== false,
            canEquipmentRequests: Boolean(a.canEquipmentRequests),
            canQualityReports: Boolean(a.canQualityReports),
            canSiteDiary: Boolean(a.canSiteDiary),
            canMeasurements: Boolean(a.canMeasurements),
            canSubcontractors: Boolean(a.canSubcontractors),
            canViewFinancials: Boolean(a.canViewFinancials),
            isActive: true,
            assignedBy: actorUsername,
          },
          create: {
            userId,
            projectId: a.projectId,
            projectRole: a.projectRole || "PROJECT_COORDINATOR",
            isPrimary: Boolean(a.isPrimary),
            canMaterialRequests: a.canMaterialRequests !== false,
            canMaterialTransfers: Boolean(a.canMaterialTransfers),
            canPurchaseRequests: a.canPurchaseRequests !== false,
            canEquipmentRequests: Boolean(a.canEquipmentRequests),
            canQualityReports: Boolean(a.canQualityReports),
            canSiteDiary: Boolean(a.canSiteDiary),
            canMeasurements: Boolean(a.canMeasurements),
            canSubcontractors: Boolean(a.canSubcontractors),
            canViewFinancials: Boolean(a.canViewFinancials),
            isActive: true,
            assignedBy: actorUsername,
          },
        });

        // If assignment role is PROJECT_MANAGER and isPrimary, update project managerId
        if (a.isPrimary && a.projectRole === "PROJECT_MANAGER") {
          await tx.project.update({
            where: { id: a.projectId },
            data: { managerId: userId },
          });
        }
      }

      // Record detailed audit log
      await tx.auditLog.create({
        data: {
          userId: actorId,
          action: "ASSIGN_USER_PROJECTS",
          entity: "User",
          entityId: userId,
          changes: {
            assignedBy: actorUsername,
            userName: `${user.firstName} ${user.lastName}`,
            assignedCount: assignments.length,
            assignments: assignments.map((a) => ({
              projectId: a.projectId,
              projectRole: a.projectRole,
              isPrimary: a.isPrimary,
              tasks: {
                mr: a.canMaterialRequests,
                mt: a.canMaterialTransfers,
                pr: a.canPurchaseRequests,
                eq: a.canEquipmentRequests,
                qa: a.canQualityReports,
                diary: a.canSiteDiary,
                measurements: a.canMeasurements,
                subcontracts: a.canSubcontractors,
                financials: a.canViewFinancials,
              },
            })),
          },
        },
      });
    });

    revalidatePath("/settings/users");
    revalidatePath("/projects");
    revalidatePath("/materials/requests");
    revalidatePath("/procurement/requisitions");

    return {
      success: true,
      message: `Successfully configured ${assignments.length} project assignment(s) with specific operational permissions for ${user.firstName} ${user.lastName}.`,
    };
  } catch (error: any) {
    console.error("assignUserProjectsWithPermissions error:", error);
    return {
      success: false,
      error: error.message || "Failed to update user project assignments.",
    };
  }
}

/**
 * Removes a single project assignment from a user.
 */
export async function removeProjectAssignment(
  userId: string,
  projectId: string
): Promise<{ success: boolean; message?: string; error?: string }> {
  try {
    const auth = await requireUserAdminAccess();
    if (!auth.allowed) {
      return { success: false, error: auth.error };
    }
    if (!userId || !projectId) {
      return { success: false, error: "User ID and Project ID are required." };
    }

    await prisma.projectAssignment.deleteMany({
      where: { userId, projectId },
    });

    // Also clear managerId if this user was the manager
    await prisma.project.updateMany({
      where: { id: projectId, managerId: userId },
      data: { managerId: null },
    });

    await prisma.auditLog.create({
      data: {
        action: "REMOVE_PROJECT_ASSIGNMENT",
        entity: "User",
        entityId: userId,
        changes: { projectId },
      },
    });

    revalidatePath("/settings/users");
    revalidatePath("/projects");
    return { success: true, message: "Project assignment removed successfully." };
  } catch (error: any) {
    console.error("removeProjectAssignment error:", error);
    return { success: false, error: error.message || "Failed to remove assignment." };
  }
}

/**
 * Backward-compatible helper for assigning project IDs with default permissions.
 */
export async function assignUserProjects(
  userId: string,
  projectIds: string[]
): Promise<{ success: boolean; message?: string; error?: string }> {
  const configs: ProjectAssignmentConfig[] = projectIds.map((projectId, idx) => ({
    projectId,
    projectRole: idx === 0 ? "PROJECT_COORDINATOR" : "OFFICE_ENGINEER",
    isPrimary: idx === 0,
    canMaterialRequests: true,
    canMaterialTransfers: false,
    canPurchaseRequests: true,
    canEquipmentRequests: false,
    canQualityReports: false,
    canSiteDiary: true,
    canMeasurements: true,
    canSubcontractors: false,
    canViewFinancials: true,
  }));

  return assignUserProjectsWithPermissions(userId, configs);
}


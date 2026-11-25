import { prisma } from "./prisma";
export * from "./projectAccessConstants";
import {
  ProjectTaskPermission,
  isUserUniversalAdmin,
  UserProjectAccessCheck,
  TASK_PERMISSION_DEFS,
} from "./projectAccessConstants";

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

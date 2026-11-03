"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { requireProjectPermission, requireModulePermission } from "@/lib/permissions";
import {
  validateFormData,
  CreateProjectSchema,
  UpdateProjectSchema,
} from "@/lib/validation";

function safeRevalidate(path: string) {
  try {
    revalidatePath(path);
  } catch {
    // Graceful fallback when invoked outside Next.js request store
  }
}

export async function createProject(
  formData: FormData
): Promise<{ success: boolean; message?: string; projectId?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "PROJECTS", "CREATE", "PMO_CREATE_PROJECT");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const validation = validateFormData(CreateProjectSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }
    const {
      code,
      name,
      description,
      location,
      status,
      budget,
      startDate: startDateStr,
      endDate: endDateStr,
      managerId,
    } = validation.data;

    const existing = await prisma.project.findUnique({
      where: { code },
    });

    if (existing) {
      return {
        success: false,
        message: `Project with code "${code}" already exists (${existing.name}).`,
      };
    }

    const startDate = startDateStr ? new Date(startDateStr) : null;
    const endDate = endDateStr ? new Date(endDateStr) : null;

    const project = await prisma.project.create({
      data: {
        code,
        name,
        description: description || null,
        location: location || null,
        status,
        budget: budget ?? null,
        startDate,
        endDate,
        managerId: managerId || null,
      },
    });

    // Seed standard cost categories for project
    try {
      const standardCategories = [
        { code: "A", name: "SUB-STRUCTURE", displayOrder: 1 },
        { code: "B", name: "SUPER-STRUCTURE", displayOrder: 2 },
        { code: "C", name: "FINISHING WORKS", displayOrder: 3 },
        { code: "D", name: "MEP INSTALLATIONS", displayOrder: 4 },
        { code: "E", name: "EXTERNAL WORKS", displayOrder: 5 },
      ];
      await prisma.costCategory.createMany({
        data: standardCategories.map((c) => ({
          ...c,
          projectId: project.id,
        })),
      });
    } catch {
      // Continue if categories already exist
    }

    if (project.managerId) {
      try {
        await prisma.projectAssignment.upsert({
          where: {
            userId_projectId: {
              userId: project.managerId,
              projectId: project.id,
            },
          },
          update: {
            isPrimary: true,
            isActive: true,
            projectRole: "Project Manager",
            canMaterialRequests: true,
            canMaterialTransfers: true,
            canPurchaseRequests: true,
            canEquipmentRequests: true,
            canQualityReports: true,
            canSiteDiary: true,
            canMeasurements: true,
            canSubcontractors: true,
            canViewFinancials: true,
          },
          create: {
            userId: project.managerId,
            projectId: project.id,
            projectRole: "Project Manager",
            isPrimary: true,
            isActive: true,
            canMaterialRequests: true,
            canMaterialTransfers: true,
            canPurchaseRequests: true,
            canEquipmentRequests: true,
            canQualityReports: true,
            canSiteDiary: true,
            canMeasurements: true,
            canSubcontractors: true,
            canViewFinancials: true,
          },
        });
      } catch (err) {
        console.warn("Could not auto-create primary ProjectAssignment for manager:", err);
      }
    }

    await prisma.auditLog.create({
      data: {
        action: "CREATE_PROJECT",
        entity: "Project",
        entityId: project.id,
        changes: {
          code,
          name,
          location,
          status,
          budget,
        },
      },
    });

    revalidatePath("/projects");
    revalidatePath(`/projects/${project.id}`);
    return {
      success: true,
      message: `Project "${code} - ${name}" created successfully.`,
      projectId: project.id,
    };
  } catch (error: any) {
    console.error("Error creating project:", error);
    return {
      success: false,
      message: error.message || "Failed to create project.",
    };
  }
}

export async function updateProject(
  id: string,
  formData: FormData
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "PROJECTS", "UPDATE", "PMO_CREATE_PROJECT");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    if (!id || typeof id !== "string") {
      return { success: false, message: "Valid Project ID is required." };
    }

    const validation = validateFormData(UpdateProjectSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }
    const {
      name,
      description,
      location,
      status,
      budget,
      startDate: startDateStr,
      endDate: endDateStr,
      managerId,
    } = validation.data;

    const startDate = startDateStr ? new Date(startDateStr) : null;
    const endDate = endDateStr ? new Date(endDateStr) : null;

    const updated = await prisma.project.update({
      where: { id },
      data: {
        name,
        description: description || null,
        location: location || null,
        status,
        budget: budget ?? null,
        startDate,
        endDate,
        managerId: managerId || null,
      },
    });

    if (updated.managerId) {
      try {
        await prisma.projectAssignment.upsert({
          where: {
            userId_projectId: {
              userId: updated.managerId,
              projectId: updated.id,
            },
          },
          update: {
            isPrimary: true,
            isActive: true,
            projectRole: "Project Manager",
            canMaterialRequests: true,
            canMaterialTransfers: true,
            canPurchaseRequests: true,
            canEquipmentRequests: true,
            canQualityReports: true,
            canSiteDiary: true,
            canMeasurements: true,
            canSubcontractors: true,
            canViewFinancials: true,
          },
          create: {
            userId: updated.managerId,
            projectId: updated.id,
            projectRole: "Project Manager",
            isPrimary: true,
            isActive: true,
            canMaterialRequests: true,
            canMaterialTransfers: true,
            canPurchaseRequests: true,
            canEquipmentRequests: true,
            canQualityReports: true,
            canSiteDiary: true,
            canMeasurements: true,
            canSubcontractors: true,
            canViewFinancials: true,
          },
        });
      } catch (err) {
        console.warn("Could not sync ProjectAssignment for updated project manager:", err);
      }
    }

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_PROJECT",
        entity: "Project",
        entityId: id,
        changes: {
          name,
          location,
          status,
          budget,
        },
      },
    });

    revalidatePath("/projects");
    revalidatePath(`/projects/${id}`);
    return {
      success: true,
      message: `Project "${updated.code}" updated successfully.`,
    };
  } catch (error: any) {
    console.error("Error updating project:", error);
    return {
      success: false,
      message: error.message || "Failed to update project.",
    };
  }
}

export async function updateProjectStatus(
  id: string,
  newStatus: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "PROJECTS", "UPDATE", "PMO_CREATE_PROJECT");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const project = await prisma.project.findUnique({
      where: { id },
      select: { code: true, name: true, status: true },
    });

    if (!project) {
      return { success: false, message: "Project not found." };
    }

    await prisma.project.update({
      where: { id },
      data: { status: newStatus },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_PROJECT_STATUS",
        entity: "Project",
        entityId: id,
        changes: {
          previousStatus: project.status,
          newStatus,
        },
      },
    });

    revalidatePath("/projects");
    revalidatePath(`/projects/${id}`);
    return {
      success: true,
      message: `Project ${project.code} status changed to ${newStatus}.`,
    };
  } catch (error: any) {
    console.error("Error changing project status:", error);
    return {
      success: false,
      message: error.message || "Failed to update project status.",
    };
  }
}

export async function deleteProject(
  id: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "PROJECTS", "DELETE", "PMO_CREATE_PROJECT");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const project = await prisma.project.findUnique({
      where: { id },
      include: {
        contracts: true,
        phases: true,
        subContractors: true,
      },
    });

    if (!project) {
      return { success: false, message: "Project not found." };
    }

    if (project.contracts.length > 0 || project.subContractors.length > 0) {
      return {
        success: false,
        message: `Cannot delete project ${project.code} with active contracts (${project.contracts.length}) or subcontractors (${project.subContractors.length}).`,
      };
    }

    await prisma.project.delete({
      where: { id },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_PROJECT",
        entity: "Project",
        entityId: id,
        changes: {
          code: project.code,
          name: project.name,
        },
      },
    });

    revalidatePath("/projects");
    return {
      success: true,
      message: `Project ${project.code} deleted successfully.`,
    };
  } catch (error: any) {
    console.error("Error deleting project:", error);
    return {
      success: false,
      message: error.message || "Failed to delete project.",
    };
  }
}

export async function assignProjectUser(
  projectId: string,
  userId: string | null
): Promise<{ success: boolean; message?: string }> {
  try {
    if (!projectId) {
      return { success: false, message: "Valid Project ID is required." };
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
            message: permCheck.message || "Permission Denied: Missing PMO_ASSIGN_PROJECT permission.",
          };
        }
      }
    } catch {
      // In headless or direct execution without active HTTP request store, fallback gracefully
    }

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: { manager: true },
    });

    if (!project) {
      return { success: false, message: "Project not found." };
    }

    let newUser = null;
    if (userId) {
      newUser = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, firstName: true, lastName: true, username: true },
      });
      if (!newUser) {
        return { success: false, message: "Selected user not found." };
      }
    }

    await prisma.project.update({
      where: { id: projectId },
      data: { managerId: userId },
    });

    // Synchronize ProjectAssignment record
    if (userId) {
      await prisma.projectAssignment.updateMany({
        where: { projectId, isPrimary: true },
        data: { isPrimary: false },
      });

      await prisma.projectAssignment.upsert({
        where: {
          userId_projectId: {
            userId,
            projectId,
          },
        },
        create: {
          userId,
          projectId,
          projectRole: "PROJECT_MANAGER",
          isPrimary: true,
          isActive: true,
          canMaterialRequests: true,
          canMaterialTransfers: true,
          canPurchaseRequests: true,
          canEquipmentRequests: true,
          canQualityReports: true,
          canSiteDiary: true,
          canMeasurements: true,
          canSubcontractors: true,
          canViewFinancials: true,
          assignedBy: actorUsername,
        },
        update: {
          projectRole: "PROJECT_MANAGER",
          isPrimary: true,
          isActive: true,
          canMaterialRequests: true,
          canMaterialTransfers: true,
          canPurchaseRequests: true,
          canEquipmentRequests: true,
          canQualityReports: true,
          canSiteDiary: true,
          canMeasurements: true,
          canSubcontractors: true,
          canViewFinancials: true,
        },
      });
    } else {
      await prisma.projectAssignment.updateMany({
        where: { projectId, isPrimary: true },
        data: { isPrimary: false },
      });
    }

    await prisma.auditLog.create({
      data: {
        userId: actorId,
        action: "ASSIGN_PROJECT_USER",
        entity: "Project",
        entityId: projectId,
        changes: {
          projectCode: project.code,
          projectName: project.name,
          assignedBy: actorUsername,
          previousManager: project.manager
            ? `${project.manager.firstName} ${project.manager.lastName}`
            : "Unassigned",
          newManager: newUser
            ? `${newUser.firstName} ${newUser.lastName} (@${newUser.username})`
            : "Unassigned",
        },
      },
    });

    revalidatePath("/projects");
    revalidatePath(`/projects/${projectId}`);
    revalidatePath("/settings/users");

    return {
      success: true,
      message: newUser
        ? `Project ${project.code} successfully assigned to ${newUser.firstName} ${newUser.lastName}.`
        : `Project ${project.code} manager unassigned.`,
    };
  } catch (error: any) {
    console.error("Error assigning project user:", error);
    return {
      success: false,
      message: error.message || "Failed to assign project user.",
    };
  }
}

export async function assignProjectTeamMember(
  projectId: string,
  userId: string,
  config: {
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
  }
): Promise<{ success: boolean; message?: string }> {
  try {
    if (!projectId || !userId) {
      return { success: false, message: "Project ID and User ID are required." };
    }

    let actorUsername = "System";
    let actorId: string | null = null;
    try {
      const session = await getServerSession(authOptions);
      if (session?.user) {
        actorId = (session.user as any).id;
        actorUsername = (session.user as any).username || session.user.name;
        const permCheck = await requireProjectPermission(actorId, "PMO_ASSIGN_PROJECT");
        if (!permCheck.allowed) {
          return { success: false, message: permCheck.message || "Permission Denied." };
        }
      }
    } catch {}

    const [project, user] = await Promise.all([
      prisma.project.findUnique({ where: { id: projectId } }),
      prisma.user.findUnique({ where: { id: userId } }),
    ]);

    if (!project || !user) {
      return { success: false, message: "Project or User not found." };
    }

    await prisma.$transaction(async (tx) => {
      if (config.isPrimary) {
        await tx.projectAssignment.updateMany({
          where: { projectId, isPrimary: true },
          data: { isPrimary: false },
        });
        await tx.project.update({
          where: { id: projectId },
          data: { managerId: userId },
        });
      }

      await tx.projectAssignment.upsert({
        where: {
          userId_projectId: {
            userId,
            projectId,
          },
        },
        create: {
          userId,
          projectId,
          projectRole: config.projectRole || "PROJECT_COORDINATOR",
          isPrimary: Boolean(config.isPrimary),
          isActive: true,
          canMaterialRequests: Boolean(config.canMaterialRequests),
          canMaterialTransfers: Boolean(config.canMaterialTransfers),
          canPurchaseRequests: Boolean(config.canPurchaseRequests),
          canEquipmentRequests: Boolean(config.canEquipmentRequests),
          canQualityReports: Boolean(config.canQualityReports),
          canSiteDiary: Boolean(config.canSiteDiary),
          canMeasurements: Boolean(config.canMeasurements),
          canSubcontractors: Boolean(config.canSubcontractors),
          canViewFinancials: Boolean(config.canViewFinancials),
          assignedBy: actorUsername,
        },
        update: {
          projectRole: config.projectRole || "PROJECT_COORDINATOR",
          isPrimary: Boolean(config.isPrimary),
          isActive: true,
          canMaterialRequests: Boolean(config.canMaterialRequests),
          canMaterialTransfers: Boolean(config.canMaterialTransfers),
          canPurchaseRequests: Boolean(config.canPurchaseRequests),
          canEquipmentRequests: Boolean(config.canEquipmentRequests),
          canQualityReports: Boolean(config.canQualityReports),
          canSiteDiary: Boolean(config.canSiteDiary),
          canMeasurements: Boolean(config.canMeasurements),
          canSubcontractors: Boolean(config.canSubcontractors),
          canViewFinancials: Boolean(config.canViewFinancials),
        },
      });

      await tx.auditLog.create({
        data: {
          userId: actorId,
          action: "ASSIGN_PROJECT_TEAM_MEMBER",
          entity: "ProjectAssignment",
          entityId: `${userId}:${projectId}`,
          changes: {
            projectCode: project.code,
            userName: `${user.firstName} ${user.lastName}`,
            role: config.projectRole,
            isPrimary: config.isPrimary,
            assignedBy: actorUsername,
          },
        },
      });
    });

    revalidatePath("/projects");
    revalidatePath(`/projects/${projectId}`);
    revalidatePath("/settings/users");
    return { success: true, message: `${user.firstName} ${user.lastName} successfully assigned to ${project.name}.` };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to assign team member." };
  }
}

export async function removeProjectTeamMember(
  projectId: string,
  userId: string
): Promise<{ success: boolean; message?: string }> {
  try {
    if (!projectId || !userId) {
      return { success: false, message: "Project ID and User ID are required." };
    }

    const assignment = await prisma.projectAssignment.findUnique({
      where: {
        userId_projectId: { userId, projectId },
      },
      include: { project: true, user: true },
    });

    if (!assignment) {
      return { success: false, message: "Assignment record not found." };
    }

    await prisma.$transaction(async (tx) => {
      await tx.projectAssignment.delete({
        where: { id: assignment.id },
      });

      if (assignment.isPrimary) {
        await tx.project.update({
          where: { id: projectId },
          data: { managerId: null },
        });
      }

      await tx.auditLog.create({
        data: {
          action: "REMOVE_PROJECT_TEAM_MEMBER",
          entity: "ProjectAssignment",
          entityId: assignment.id,
          changes: {
            projectCode: assignment.project.code,
            userName: `${assignment.user.firstName} ${assignment.user.lastName}`,
          },
        },
      });
    });

    revalidatePath("/projects");
    revalidatePath(`/projects/${projectId}`);
    revalidatePath("/settings/users");
    return { success: true, message: "Assignment successfully removed." };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to remove assignment." };
  }
}


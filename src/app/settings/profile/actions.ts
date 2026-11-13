"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import bcrypt from "bcryptjs";

export interface UserProfileData {
  id: string;
  username: string;
  email: string | null;
  firstName: string;
  lastName: string;
  fullName: string;
  jobTitle: string | null;
  department: string | null;
  phoneNumber: string | null;
  staffId: string | null;
  approvalLimit: number;
  lastLogin: string | null;
  notes: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  role: {
    id: string;
    name: string;
    code: string | null;
    description: string | null;
    permissions: Array<{
      id: string;
      name: string;
      module: string;
      action: string;
      description: string | null;
    }>;
  };
  permittedModules: string[];
  projectAssignments: Array<{
    id: string;
    projectId: string;
    projectCode: string;
    projectName: string;
    projectLocation: string | null;
    projectStatus: string;
    projectRole: string;
    canMaterialRequests: boolean;
    canMaterialTransfers: boolean;
    canPurchaseRequests: boolean;
    canEquipmentRequests: boolean;
    canQualityReports: boolean;
    canSiteDiary: boolean;
    canMeasurements: boolean;
    canSubcontractors: boolean;
    canViewFinancials: boolean;
    isPrimary: boolean;
    assignedAt: string;
  }>;
  projectsManaged: Array<{
    id: string;
    code: string;
    name: string;
    status: string;
    location: string | null;
  }>;
  linkedEmployee: {
    id: string;
    employeeCode: string;
    firstName: string;
    lastName: string;
    nameAmharic: string | null;
    department: string;
    position: string;
    positionAmharic: string | null;
    basicSalary: number;
    employmentType: string;
    tinNumber: string | null;
    pensionId: string | null;
    hireDate: string;
    status: string;
    photoUrl: string | null;
    bankAccount: string | null;
    location: string | null;
  } | null;
  recentAuditLogs: Array<{
    id: string;
    action: string;
    entity: string;
    entityId: string | null;
    timestamp: string;
    changes: any;
  }>;
}

export async function getMyProfile(): Promise<UserProfileData | null> {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return null;
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      include: {
        role: {
          include: {
            permissions: true,
          },
        },
        projectAssignments: {
          include: {
            project: {
              select: {
                id: true,
                code: true,
                name: true,
                location: true,
                status: true,
              },
            },
          },
          orderBy: {
            assignedAt: "desc",
          },
        },
        projectsManaged: {
          select: {
            id: true,
            code: true,
            name: true,
            status: true,
            location: true,
          },
          orderBy: {
            name: "asc",
          },
        },
      },
    });

    if (!user) {
      return null;
    }

    // Attempt to locate linked Employee record
    let linkedEmployeeRecord: any = null;
    if (user.staffId) {
      linkedEmployeeRecord = await prisma.employee.findFirst({
        where: {
          OR: [
            { employeeCode: user.staffId },
            { id: user.staffId },
          ],
        },
      });
    }

    if (!linkedEmployeeRecord && user.email) {
      linkedEmployeeRecord = await prisma.employee.findFirst({
        where: {
          OR: [
            { employeeCode: { contains: user.username, mode: "insensitive" } },
            {
              firstName: { equals: user.firstName, mode: "insensitive" },
              lastName: { equals: user.lastName, mode: "insensitive" },
            },
          ],
        },
      });
    }

    // Fetch user's recent audit activities
    const recentAuditLogs = await prisma.auditLog.findMany({
      where: { userId: user.id },
      orderBy: { timestamp: "desc" },
      take: 20,
    });

    // Derive permitted modules
    const isAdmin =
      user.role.code === "ROLE_SYS_ADMIN" ||
      user.role.name.toLowerCase().includes("administrator");

    const permittedModules = isAdmin
      ? [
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
          "SYSTEM",
        ]
      : Array.from(new Set(user.role.permissions.map((p) => p.module)));

    return {
      id: user.id,
      username: user.username,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      fullName: `${user.firstName} ${user.lastName}`.trim(),
      jobTitle: user.jobTitle,
      department: user.department,
      phoneNumber: user.phoneNumber,
      staffId: user.staffId,
      approvalLimit: user.approvalLimit ? Number(user.approvalLimit) : 0,
      lastLogin: user.lastLogin ? user.lastLogin.toISOString() : null,
      notes: user.notes,
      isActive: user.isActive,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
      role: {
        id: user.role.id,
        name: user.role.name,
        code: user.role.code,
        description: user.role.description,
        permissions: user.role.permissions.map((p) => ({
          id: p.id,
          name: p.name,
          module: p.module,
          action: p.action,
          description: p.description,
        })),
      },
      permittedModules,
      projectAssignments: user.projectAssignments.map((pa) => ({
        id: pa.id,
        projectId: pa.projectId,
        projectCode: pa.project?.code || "N/A",
        projectName: pa.project?.name || "Unnamed Project",
        projectLocation: pa.project?.location || null,
        projectStatus: pa.project?.status || "ACTIVE",
        projectRole: pa.projectRole,
        canMaterialRequests: pa.canMaterialRequests,
        canMaterialTransfers: pa.canMaterialTransfers,
        canPurchaseRequests: pa.canPurchaseRequests,
        canEquipmentRequests: pa.canEquipmentRequests,
        canQualityReports: pa.canQualityReports,
        canSiteDiary: pa.canSiteDiary,
        canMeasurements: pa.canMeasurements,
        canSubcontractors: pa.canSubcontractors,
        canViewFinancials: pa.canViewFinancials,
        isPrimary: pa.isPrimary,
        assignedAt: pa.assignedAt.toISOString(),
      })),
      projectsManaged: user.projectsManaged.map((pm) => ({
        id: pm.id,
        code: pm.code,
        name: pm.name,
        status: pm.status,
        location: pm.location,
      })),
      linkedEmployee: linkedEmployeeRecord
        ? {
            id: linkedEmployeeRecord.id,
            employeeCode: linkedEmployeeRecord.employeeCode,
            firstName: linkedEmployeeRecord.firstName,
            lastName: linkedEmployeeRecord.lastName,
            nameAmharic: linkedEmployeeRecord.nameAmharic,
            department: linkedEmployeeRecord.department,
            position: linkedEmployeeRecord.position,
            positionAmharic: linkedEmployeeRecord.positionAmharic,
            basicSalary: Number(linkedEmployeeRecord.basicSalary || 0),
            employmentType: linkedEmployeeRecord.employmentType || "PERMANENT",
            tinNumber: linkedEmployeeRecord.tinNumber,
            pensionId: linkedEmployeeRecord.pensionId,
            hireDate: linkedEmployeeRecord.hireDate ? linkedEmployeeRecord.hireDate.toISOString() : "",
            status: linkedEmployeeRecord.status,
            photoUrl: linkedEmployeeRecord.photoUrl,
            bankAccount: linkedEmployeeRecord.bankAccount,
            location: linkedEmployeeRecord.location,
          }
        : null,
      recentAuditLogs: recentAuditLogs.map((log) => ({
        id: log.id,
        action: log.action,
        entity: log.entity,
        entityId: log.entityId,
        timestamp: log.timestamp.toISOString(),
        changes: log.changes,
      })),
    };
  } catch (error) {
    console.error("Error fetching user profile:", error);
    return null;
  }
}

export async function updateMyProfile(formData: FormData): Promise<{ success: boolean; message?: string; error?: string }> {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return { success: false, error: "Authentication session expired. Please sign in again." };
    }

    const firstName = (formData.get("firstName") as string)?.trim();
    const lastName = (formData.get("lastName") as string)?.trim();
    const email = (formData.get("email") as string)?.trim() || null;
    const phoneNumber = (formData.get("phoneNumber") as string)?.trim() || null;
    const jobTitle = (formData.get("jobTitle") as string)?.trim() || null;
    const department = (formData.get("department") as string)?.trim() || null;
    const notes = (formData.get("notes") as string)?.trim() || null;

    if (!firstName || !lastName) {
      return { success: false, error: "First name and last name are required fields." };
    }

    // Check email uniqueness if email is provided
    if (email) {
      const existingUserWithEmail = await prisma.user.findFirst({
        where: {
          email: { equals: email, mode: "insensitive" },
          NOT: { id: session.user.id },
        },
      });

      if (existingUserWithEmail) {
        return { success: false, error: `Email '${email}' is already in use by another user account.` };
      }
    }

    const previousUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { firstName: true, lastName: true, email: true, phoneNumber: true, jobTitle: true, department: true },
    });

    const updatedUser = await prisma.user.update({
      where: { id: session.user.id },
      data: {
        firstName,
        lastName,
        email,
        phoneNumber,
        jobTitle,
        department,
        notes,
      },
    });

    // Record Audit Log
    await prisma.auditLog.create({
      data: {
        action: "UPDATE_MY_PROFILE",
        entity: "User",
        entityId: updatedUser.id,
        userId: updatedUser.id,
        changes: {
          before: previousUser,
          after: { firstName, lastName, email, phoneNumber, jobTitle, department },
          updatedBy: session.user.username || updatedUser.username,
        },
      },
    });

    revalidatePath("/settings/profile");
    revalidatePath("/profile");
    revalidatePath("/settings");

    return {
      success: true,
      message: "Your profile details have been saved successfully.",
    };
  } catch (error: any) {
    console.error("Error updating user profile:", error);
    return {
      success: false,
      error: error?.message || "Failed to update profile details. Please try again.",
    };
  }
}

export async function changeMyPassword(formData: FormData): Promise<{ success: boolean; message?: string; error?: string }> {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return { success: false, error: "Authentication session expired. Please sign in again." };
    }

    const currentPassword = formData.get("currentPassword") as string;
    const newPassword = formData.get("newPassword") as string;
    const confirmPassword = formData.get("confirmPassword") as string;

    if (!currentPassword || !newPassword || !confirmPassword) {
      return { success: false, error: "Please enter your current password and your new password." };
    }

    if (newPassword !== confirmPassword) {
      return { success: false, error: "The new password and confirmation password do not match." };
    }

    if (newPassword.length < 8) {
      return { success: false, error: "New password must be at least 8 characters long for security compliance." };
    }

    // Complexity checks: must have at least one letter and at least one number
    const hasLetter = /[a-zA-Z]/.test(newPassword);
    const hasNumber = /[0-9]/.test(newPassword);
    if (!hasLetter || !hasNumber) {
      return { success: false, error: "New password must contain a combination of letters and numbers." };
    }

    // Verify current password against database
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    });

    if (!user) {
      return { success: false, error: "User account not found." };
    }

    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isCurrentPasswordValid) {
      return { success: false, error: "The current password you entered is incorrect." };
    }

    // Prevent reusing the same password
    const isSamePassword = await bcrypt.compare(newPassword, user.passwordHash);
    if (isSamePassword) {
      return { success: false, error: "New password must be different from your current password." };
    }

    // Hash new password
    const newPasswordHash = await bcrypt.hash(newPassword, 10);

    // Update password in database
    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: newPasswordHash,
      },
    });

    // Record security audit log
    await prisma.auditLog.create({
      data: {
        action: "CHANGE_MY_PASSWORD",
        entity: "User",
        entityId: user.id,
        userId: user.id,
        changes: {
          method: "SELF_SERVICE_PROFILE",
          username: user.username,
          timestamp: new Date().toISOString(),
        },
      },
    });

    return {
      success: true,
      message: "Your password has been changed successfully. Please keep your credentials secure.",
    };
  } catch (error: any) {
    console.error("Error changing password:", error);
    return {
      success: false,
      error: error?.message || "Failed to update password. Please try again.",
    };
  }
}

export async function updateMyPreferences(formData: FormData): Promise<{ success: boolean; message?: string; error?: string }> {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return { success: false, error: "Session expired." };
    }

    const theme = (formData.get("theme") as string) || "system";
    const calendar = (formData.get("calendar") as string) || "ethiopian";
    const language = (formData.get("language") as string) || "en";
    const emailAlerts = formData.get("emailAlerts") === "true";
    const approvalAlerts = formData.get("approvalAlerts") === "true";

    // Store in user notes as structured metadata if desired or record in audit log
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { notes: true },
    });

    let currentNotes = user?.notes || "";
    const prefMarker = "---USER_PREFERENCES---";
    const prefJson = JSON.stringify({
      theme,
      calendar,
      language,
      emailAlerts,
      approvalAlerts,
      updatedAt: new Date().toISOString(),
    });

    let newNotes = "";
    if (currentNotes.includes(prefMarker)) {
      const parts = currentNotes.split(prefMarker);
      newNotes = `${parts[0].trim()}\n\n${prefMarker}\n${prefJson}`;
    } else {
      newNotes = currentNotes ? `${currentNotes}\n\n${prefMarker}\n${prefJson}` : `${prefMarker}\n${prefJson}`;
    }

    await prisma.user.update({
      where: { id: session.user.id },
      data: {
        notes: newNotes,
      },
    });

    revalidatePath("/settings/profile");

    return {
      success: true,
      message: "Personal preferences saved successfully.",
    };
  } catch (error: any) {
    console.error("Error updating user preferences:", error);
    return {
      success: false,
      error: error?.message || "Failed to save preferences.",
    };
  }
}

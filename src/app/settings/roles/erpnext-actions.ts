"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireModulePermission } from "@/lib/permissions";
import {
  ERP_DOCTYPES,
  DEFAULT_ROLE_PROFILE_SPECS,
  buildDefaultMatrixRuleForRole,
  ErpNextPermFlagKey,
} from "@/lib/erpnextPermissions";

function revalidateGovernance() {
  revalidatePath("/settings/roles");
  revalidatePath("/settings/users");
  revalidatePath("/settings/workflows");
  revalidatePath("/approvals");
}

async function requireGovernanceAdmin() {
  const perm = await requireModulePermission(undefined, "SYSTEM", "UPDATE", "MANAGE_ROLES");
  if (!perm.allowed) {
    const fallback = await requireModulePermission(undefined, "SYSTEM", "UPDATE");
    if (!fallback.allowed) {
      return { allowed: false as const, message: perm.message || "System Administrator privilege required." };
    }
    return { allowed: true as const, userId: fallback.userId, username: fallback.username };
  }
  return { allowed: true as const, userId: perm.userId, username: perm.username };
}

/**
 * Seeds default ERPNext-style DocTypePermissionRules and RoleProfiles idempotently
 * without wiping any existing rules customized by administrators.
 */
export async function seedErpNextDefaults(): Promise<{
  success: boolean;
  rulesCreated?: number;
  profilesCreated?: number;
  message?: string;
}> {
  try {
    const auth = await requireGovernanceAdmin();
    if (!auth.allowed) return { success: false, message: auth.message };

    const roles = await prisma.role.findMany({
      select: {
        id: true,
        code: true,
        category: true,
        approvalLevel: true,
        canApprove: true,
      },
    });

    const existingRules = await prisma.docTypePermissionRule.findMany({
      select: { roleId: true, docType: true, permLevel: true },
    });
    const existingKeys = new Set(existingRules.map((r) => `${r.roleId}::${r.docType}::${r.permLevel}`));

    const toCreate: any[] = [];
    for (const role of roles) {
      for (const doc of ERP_DOCTYPES) {
        const key = `${role.id}::${doc.docType}::0`;
        if (existingKeys.has(key)) continue;
        const candidate = buildDefaultMatrixRuleForRole(role, doc);
        if (candidate) toCreate.push(candidate);
      }
    }

    if (toCreate.length > 0) {
      await prisma.docTypePermissionRule.createMany({ data: toCreate });
    }

    // Seed Role Profiles idempotently
    const roleByCode = new Map(roles.filter((r) => r.code).map((r) => [r.code!, r.id]));
    let profilesCreated = 0;
    for (const spec of DEFAULT_ROLE_PROFILE_SPECS) {
      const existing = await prisma.roleProfile.findUnique({ where: { code: spec.code } });
      if (existing) continue;
      const roleIds = spec.roleCodes.map((c) => roleByCode.get(c)).filter(Boolean) as string[];
      if (roleIds.length === 0) continue;
      await prisma.roleProfile.create({
        data: {
          code: spec.code,
          name: spec.name,
          category: spec.category,
          description: spec.description,
          roleIdsJson: JSON.stringify(roleIds),
          primaryRoleId: roleIds[0] || null,
          isSystem: true,
        },
      });
      profilesCreated++;
    }

    await prisma.auditLog.create({
      data: {
        userId: auth.userId || null,
        action: "SEED_ERPNEXT_RBAC_DEFAULTS",
        entity: "DocTypePermissionRule",
        entityId: "bulk",
        changes: { rulesCreated: toCreate.length, profilesCreated },
      },
    });

    revalidateGovernance();
    return {
      success: true,
      rulesCreated: toCreate.length,
      profilesCreated,
      message: `Initialized ${toCreate.length} permission rule(s) and ${profilesCreated} role profile(s).`,
    };
  } catch (error: any) {
    console.error("seedErpNextDefaults error:", error);
    return { success: false, message: error?.message || "Failed to initialize defaults." };
  }
}

export async function toggleDocTypePermissionFlag(params: {
  ruleId: string;
  flag: ErpNextPermFlagKey;
  value: boolean;
}): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireGovernanceAdmin();
    if (!auth.allowed) return { success: false, message: auth.message };

    const updated = await prisma.docTypePermissionRule.update({
      where: { id: params.ruleId },
      data: { [params.flag]: params.value },
      include: { role: { select: { name: true, code: true } } },
    });

    await prisma.auditLog.create({
      data: {
        userId: auth.userId || null,
        action: "TOGGLE_DOCTYPE_PERMISSION",
        entity: "DocTypePermissionRule",
        entityId: updated.id,
        changes: {
          role: updated.role.name,
          docType: updated.docType,
          permLevel: updated.permLevel,
          flag: params.flag,
          value: params.value,
        },
      },
    });

    revalidateGovernance();
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to update permission flag." };
  }
}

export async function setRowPermissionsBulk(params: {
  ruleId: string;
  mode: "ALL" | "READ_ONLY" | "CLEAR";
}): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireGovernanceAdmin();
    if (!auth.allowed) return { success: false, message: auth.message };

    const existing = await prisma.docTypePermissionRule.findUnique({ where: { id: params.ruleId } });
    if (!existing) return { success: false, message: "Rule not found." };

    const docMeta = ERP_DOCTYPES.find((d) => d.docType === existing.docType);
    const sub = Boolean(docMeta?.isSubmittable);

    const data =
      params.mode === "ALL"
        ? {
            canSelect: true, canRead: true, canWrite: true, canCreate: true, canDelete: true,
            canSubmit: sub, canCancel: sub, canAmend: sub, canApprove: sub,
            canReport: true, canExport: true, canImport: true, canPrint: true, canEmail: true, canShare: true,
            ifOwner: false,
          }
        : params.mode === "READ_ONLY"
        ? {
            canSelect: true, canRead: true, canWrite: false, canCreate: false, canDelete: false,
            canSubmit: false, canCancel: false, canAmend: false, canApprove: false,
            canReport: true, canExport: false, canImport: false, canPrint: true, canEmail: false, canShare: false,
          }
        : {
            canSelect: false, canRead: false, canWrite: false, canCreate: false, canDelete: false,
            canSubmit: false, canCancel: false, canAmend: false, canApprove: false,
            canReport: false, canExport: false, canImport: false, canPrint: false, canEmail: false, canShare: false,
            ifOwner: false,
          };

    await prisma.docTypePermissionRule.update({ where: { id: params.ruleId }, data });
    revalidateGovernance();
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Bulk update failed." };
  }
}

export async function addDocTypePermissionRule(params: {
  roleId: string;
  docType: string;
  permLevel: number;
  customModule?: string;
  isCustom?: boolean;
  preset?: "READ_ONLY" | "CREATOR" | "FULL";
  applyToSysAdmin?: boolean;
}): Promise<{ success: boolean; ruleId?: string; message?: string }> {
  try {
    const auth = await requireGovernanceAdmin();
    if (!auth.allowed) return { success: false, message: auth.message };

    const rawDocType = (params.docType || "").trim();
    if (!rawDocType) return { success: false, message: "Document Type (DocType) is required." };

    const sanitizedDocType = rawDocType.replace(/[^a-zA-Z0-9_]/g, "");
    if (!sanitizedDocType) {
      return { success: false, message: "DocType name must contain letters or numbers." };
    }

    const docMeta = ERP_DOCTYPES.find((d) => d.docType === sanitizedDocType);
    const resolvedModule = docMeta
      ? docMeta.module
      : (params.customModule || "CUSTOM").trim().toUpperCase().replace(/[^A-Z0-9_]/g, "_") || "CUSTOM";

    const existing = await prisma.docTypePermissionRule.findUnique({
      where: {
        roleId_docType_permLevel: {
          roleId: params.roleId,
          docType: sanitizedDocType,
          permLevel: params.permLevel,
        },
      },
    });
    if (existing) {
      return { success: false, message: `Rule already exists for ${sanitizedDocType} at Level ${params.permLevel}.` };
    }

    const isSub = docMeta ? docMeta.isSubmittable : true;
    const presetFlags =
      params.preset === "FULL"
        ? {
            canSelect: true, canRead: true, canWrite: true, canCreate: true, canDelete: true,
            canSubmit: isSub, canCancel: isSub, canAmend: isSub, canApprove: isSub,
            canReport: true, canExport: true, canImport: true, canPrint: true, canEmail: true, canShare: true,
            ifOwner: false,
          }
        : params.preset === "CREATOR"
        ? {
            canSelect: true, canRead: true, canWrite: true, canCreate: true, canDelete: false,
            canSubmit: isSub, canCancel: false, canAmend: isSub, canApprove: false,
            canReport: true, canExport: false, canImport: false, canPrint: true, canEmail: false, canShare: false,
            ifOwner: true,
          }
        : {
            canSelect: true, canRead: true, canWrite: false, canCreate: false, canDelete: false,
            canSubmit: false, canCancel: false, canAmend: false, canApprove: false,
            canReport: true, canExport: false, canImport: false, canPrint: true, canEmail: false, canShare: false,
            ifOwner: false,
          };

    const created = await prisma.docTypePermissionRule.create({
      data: {
        roleId: params.roleId,
        docType: sanitizedDocType,
        module: resolvedModule,
        permLevel: params.permLevel,
        ...presetFlags,
      },
    });

    // If System Admin creates a brand-new custom DocType, optionally ensure ROLE_SYS_ADMIN also holds full rule
    if (!docMeta && params.applyToSysAdmin !== false) {
      const sysAdminRole = await prisma.role.findFirst({
        where: { OR: [{ code: "ROLE_SYS_ADMIN" }, { name: "System Administrator" }] },
        select: { id: true },
      });
      if (sysAdminRole && sysAdminRole.id !== params.roleId) {
        const hasAdminRule = await prisma.docTypePermissionRule.findUnique({
          where: {
            roleId_docType_permLevel: {
              roleId: sysAdminRole.id,
              docType: sanitizedDocType,
              permLevel: params.permLevel,
            },
          },
        });
        if (!hasAdminRule) {
          await prisma.docTypePermissionRule.create({
            data: {
              roleId: sysAdminRole.id,
              docType: sanitizedDocType,
              module: resolvedModule,
              permLevel: params.permLevel,
              canSelect: true, canRead: true, canWrite: true, canCreate: true, canDelete: true,
              canSubmit: true, canCancel: true, canAmend: true, canApprove: true,
              canReport: true, canExport: true, canImport: true, canPrint: true, canEmail: true, canShare: true,
              ifOwner: false,
            },
          });
        }
      }
    }

    await prisma.auditLog.create({
      data: {
        userId: auth.userId || null,
        action: docMeta ? "CREATE_DOCTYPE_PERMISSION" : "CREATE_CUSTOM_DOCTYPE_PERMISSION",
        entity: "DocTypePermissionRule",
        entityId: created.id,
        changes: {
          docType: sanitizedDocType,
          module: resolvedModule,
          permLevel: params.permLevel,
          roleId: params.roleId,
          preset: params.preset || "READ_ONLY",
          isCustom: !docMeta,
        },
      },
    });

    revalidateGovernance();
    return {
      success: true,
      ruleId: created.id,
      message: docMeta
        ? `Added permission rule for ${docMeta.label} (L${params.permLevel}).`
        : `Created custom DocType "${sanitizedDocType}" under ${resolvedModule}.`,
    };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to add permission rule." };
  }
}

/**
 * Adds a missing built-in DocType rule across ALL matching roles or syncs a custom permission directly onto roles.
 */
export async function syncDocumentToMatrixForAllRoles(params: {
  docType: string;
  customModule?: string;
  roleIds: string[];
  permLevel?: number;
  preset?: "READ_ONLY" | "CREATOR" | "FULL";
}): Promise<{ success: boolean; created?: number; message?: string }> {
  try {
    const auth = await requireGovernanceAdmin();
    if (!auth.allowed) return { success: false, message: auth.message };

    const sanitizedDocType = (params.docType || "").trim().replace(/[^a-zA-Z0-9_]/g, "");
    if (!sanitizedDocType) return { success: false, message: "DocType name is required." };
    if (!params.roleIds || params.roleIds.length === 0) {
      return { success: false, message: "Select at least one role." };
    }

    const docMeta = ERP_DOCTYPES.find((d) => d.docType === sanitizedDocType);
    const resolvedModule = docMeta
      ? docMeta.module
      : (params.customModule || "CUSTOM").trim().toUpperCase().replace(/[^A-Z0-9_]/g, "_") || "CUSTOM";
    const level = params.permLevel ?? 0;
    const isSub = docMeta ? docMeta.isSubmittable : true;

    const flags =
      params.preset === "FULL"
        ? {
            canSelect: true, canRead: true, canWrite: true, canCreate: true, canDelete: true,
            canSubmit: isSub, canCancel: isSub, canAmend: isSub, canApprove: isSub,
            canReport: true, canExport: true, canImport: true, canPrint: true, canEmail: true, canShare: true,
            ifOwner: false,
          }
        : params.preset === "CREATOR"
        ? {
            canSelect: true, canRead: true, canWrite: true, canCreate: true, canDelete: false,
            canSubmit: isSub, canCancel: false, canAmend: isSub, canApprove: false,
            canReport: true, canExport: false, canImport: false, canPrint: true, canEmail: false, canShare: false,
            ifOwner: true,
          }
        : {
            canSelect: true, canRead: true, canWrite: false, canCreate: false, canDelete: false,
            canSubmit: false, canCancel: false, canAmend: false, canApprove: false,
            canReport: true, canExport: false, canImport: false, canPrint: true, canEmail: false, canShare: false,
            ifOwner: false,
          };

    let created = 0;
    await prisma.$transaction(async (tx) => {
      for (const roleId of params.roleIds) {
        const exists = await tx.docTypePermissionRule.findUnique({
          where: { roleId_docType_permLevel: { roleId, docType: sanitizedDocType, permLevel: level } },
        });
        if (exists) continue;
        await tx.docTypePermissionRule.create({
          data: { roleId, docType: sanitizedDocType, module: resolvedModule, permLevel: level, ...flags },
        });
        created++;
      }
    });

    await prisma.auditLog.create({
      data: {
        userId: auth.userId || null,
        action: "BULK_ADD_CUSTOM_DOCTYPE",
        entity: "DocTypePermissionRule",
        entityId: sanitizedDocType,
        changes: { docType: sanitizedDocType, module: resolvedModule, roleCount: params.roleIds.length, created },
      },
    });

    revalidateGovernance();
    return { success: true, created, message: `Added "${sanitizedDocType}" rule to ${created} role(s).` };
  } catch (error: any) {
    return { success: false, message: error?.message || "Bulk add failed." };
  }
}

export async function deleteDocTypePermissionRule(id: string): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireGovernanceAdmin();
    if (!auth.allowed) return { success: false, message: auth.message };

    await prisma.docTypePermissionRule.delete({ where: { id } });
    revalidateGovernance();
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to remove permission rule." };
  }
}

export async function copyDocTypeRulesBetweenRoles(params: {
  sourceRoleId: string;
  targetRoleId: string;
}): Promise<{ success: boolean; copied?: number; message?: string }> {
  try {
    const auth = await requireGovernanceAdmin();
    if (!auth.allowed) return { success: false, message: auth.message };

    if (params.sourceRoleId === params.targetRoleId) {
      return { success: false, message: "Source and target roles must be different." };
    }

    const sourceRules = await prisma.docTypePermissionRule.findMany({
      where: { roleId: params.sourceRoleId },
    });
    if (sourceRules.length === 0) {
      return { success: false, message: "Source role has no permission rules to copy." };
    }

    let copied = 0;
    await prisma.$transaction(async (tx) => {
      for (const r of sourceRules) {
        await tx.docTypePermissionRule.upsert({
          where: {
            roleId_docType_permLevel: {
              roleId: params.targetRoleId,
              docType: r.docType,
              permLevel: r.permLevel,
            },
          },
          update: {
            canSelect: r.canSelect, canRead: r.canRead, canWrite: r.canWrite, canCreate: r.canCreate,
            canDelete: r.canDelete, canSubmit: r.canSubmit, canCancel: r.canCancel, canAmend: r.canAmend,
            canReport: r.canReport, canExport: r.canExport, canImport: r.canImport, canPrint: r.canPrint,
            canEmail: r.canEmail, canShare: r.canShare, canApprove: r.canApprove, ifOwner: r.ifOwner,
          },
          create: {
            roleId: params.targetRoleId, docType: r.docType, module: r.module, permLevel: r.permLevel,
            canSelect: r.canSelect, canRead: r.canRead, canWrite: r.canWrite, canCreate: r.canCreate,
            canDelete: r.canDelete, canSubmit: r.canSubmit, canCancel: r.canCancel, canAmend: r.canAmend,
            canReport: r.canReport, canExport: r.canExport, canImport: r.canImport, canPrint: r.canPrint,
            canEmail: r.canEmail, canShare: r.canShare, canApprove: r.canApprove, ifOwner: r.ifOwner,
          },
        });
        copied++;
      }
    });

    revalidateGovernance();
    return { success: true, copied, message: `Copied ${copied} rule(s) cleanly.` };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to copy rules." };
  }
}

// ============================================================================
// USER DATA SCOPES (ERPNext User Permissions)
// ============================================================================

export async function addUserDataScope(params: {
  userId: string;
  allowDocType: string;
  forValue: string;
  forLabel: string;
  applicableFor?: string | null;
  isDefault?: boolean;
}): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireGovernanceAdmin();
    if (!auth.allowed) return { success: false, message: auth.message };

    if (!params.userId || !params.allowDocType || !params.forValue) {
      return { success: false, message: "User, Allow Type, and Value are required." };
    }

    await prisma.userDataScope.create({
      data: {
        userId: params.userId,
        allowDocType: params.allowDocType,
        forValue: params.forValue,
        forLabel: params.forLabel || params.forValue,
        applicableFor: params.applicableFor || null,
        isDefault: Boolean(params.isDefault),
        createdBy: auth.username || "Admin",
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: auth.userId || null,
        action: "CREATE_USER_DATA_SCOPE",
        entity: "UserDataScope",
        entityId: params.userId,
        changes: {
          allowDocType: params.allowDocType,
          forLabel: params.forLabel,
          applicableFor: params.applicableFor || "ALL",
        },
      },
    });

    revalidateGovernance();
    return { success: true };
  } catch (error: any) {
    if (error?.code === "P2002") {
      return { success: false, message: "This data restriction rule already exists for this user." };
    }
    return { success: false, message: error?.message || "Failed to create data scope." };
  }
}

export async function deleteUserDataScope(id: string): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireGovernanceAdmin();
    if (!auth.allowed) return { success: false, message: auth.message };

    await prisma.userDataScope.delete({ where: { id } });
    revalidateGovernance();
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to delete data scope." };
  }
}

// ============================================================================
// ROLE PROFILES (ERPNext Role Bundles)
// ============================================================================

export async function upsertRoleProfile(params: {
  id?: string;
  code?: string;
  name: string;
  category: string;
  description?: string;
  roleIds: string[];
  primaryRoleId?: string | null;
}): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireGovernanceAdmin();
    if (!auth.allowed) return { success: false, message: auth.message };

    if (!params.name.trim() || params.roleIds.length === 0) {
      return { success: false, message: "Profile name and at least one role are required." };
    }

    const code =
      params.code?.trim().toUpperCase().replace(/[^A-Z0-9_]/g, "_") ||
      `PROF_${params.name.trim().toUpperCase().replace(/[^A-Z0-9]/g, "_").slice(0, 18)}`;

    const data = {
      code,
      name: params.name.trim(),
      category: params.category || "OPERATIONAL",
      description: params.description?.trim() || null,
      roleIdsJson: JSON.stringify(params.roleIds),
      primaryRoleId: params.primaryRoleId || params.roleIds[0] || null,
    };

    if (params.id) {
      await prisma.roleProfile.update({ where: { id: params.id }, data });
    } else {
      await prisma.roleProfile.create({ data });
    }

    revalidateGovernance();
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to save role profile." };
  }
}

export async function deleteRoleProfile(id: string): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireGovernanceAdmin();
    if (!auth.allowed) return { success: false, message: auth.message };

    await prisma.roleProfile.delete({ where: { id } });
    revalidateGovernance();
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to delete role profile." };
  }
}

export async function applyRoleProfileToUser(params: {
  profileId: string;
  userId: string;
}): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireGovernanceAdmin();
    if (!auth.allowed) return { success: false, message: auth.message };

    const profile = await prisma.roleProfile.findUnique({ where: { id: params.profileId } });
    if (!profile) return { success: false, message: "Role profile not found." };
    const roleId = profile.primaryRoleId || (JSON.parse(profile.roleIdsJson) as string[])[0];
    if (!roleId) return { success: false, message: "Profile has no primary role configured." };

    const role = await prisma.role.findUnique({ where: { id: roleId } });
    if (!role) return { success: false, message: "Primary role in profile no longer exists." };

    await prisma.user.update({
      where: { id: params.userId },
      data: { roleId: role.id },
    });

    await prisma.auditLog.create({
      data: {
        userId: auth.userId || null,
        action: "APPLY_ROLE_PROFILE",
        entity: "User",
        entityId: params.userId,
        changes: { profileName: profile.name, assignedPrimaryRole: role.name },
      },
    });

    revalidateGovernance();
    return { success: true, message: `Applied "${profile.name}" (primary role: ${role.name}).` };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to apply role profile." };
  }
}

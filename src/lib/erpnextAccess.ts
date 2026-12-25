import { prisma } from "@/lib/prisma";
import { ErpNextPermFlagKey } from "@/lib/erpnextPermissions";

export interface EffectivePermCheckOptions {
  permLevel?: number;
  isOwner?: boolean;
  amount?: number | null;
}

export interface EffectivePermDecision {
  allowed: boolean;
  reason: string;
  matchedRuleId?: string;
  viaAdmin?: boolean;
  ifOwnerScoped?: boolean;
}

/**
 * Runtime ERPNext-style DocType Permission Rule checker.
 * Evaluates Role -> DocType -> PermLevel (0/1/2) -> 16 granular flags + If-Owner + DoA Financial Limit.
 */
export async function checkDocTypePermission(
  userId: string | null | undefined,
  docType: string,
  flag: ErpNextPermFlagKey,
  options: EffectivePermCheckOptions = {}
): Promise<EffectivePermDecision> {
  if (!userId) {
    return { allowed: false, reason: "Authentication required." };
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      role: {
        select: {
          id: true,
          code: true,
          name: true,
          category: true,
          financialLimit: true,
          isProtected: true,
        },
      },
    },
  });

  if (!user || !user.isActive) {
    return { allowed: false, reason: "User account is inactive or not found." };
  }

  const isSysAdmin =
    user.role.code === "ROLE_SYS_ADMIN" ||
    user.role.category === "SYSTEM" ||
    user.role.name.toLowerCase().includes("administrator");

  if (isSysAdmin) {
    return {
      allowed: true,
      viaAdmin: true,
      reason: "System Administrator full governance override.",
    };
  }

  const permLevel = options.permLevel ?? 0;
  const rule = await prisma.docTypePermissionRule.findUnique({
    where: {
      roleId_docType_permLevel: {
        roleId: user.roleId,
        docType,
        permLevel,
      },
    },
  });

  if (!rule) {
    return {
      allowed: false,
      reason: `No DocTypePermissionRule configured for role "${user.role.name}" on "${docType}" at Level ${permLevel}.`,
    };
  }

  const flagValue = Boolean((rule as any)[flag]);
  if (!flagValue) {
    return {
      allowed: false,
      matchedRuleId: rule.id,
      reason: `Flag "${flag}" is denied for role "${user.role.name}" on "${docType}" (Level ${permLevel}).`,
    };
  }

  if (
    rule.ifOwner &&
    options.isOwner === false &&
    ["canWrite", "canDelete", "canSubmit", "canCancel"].includes(flag)
  ) {
    return {
      allowed: false,
      matchedRuleId: rule.id,
      ifOwnerScoped: true,
      reason: `Restricted to document owner/creator only (If Owner policy active).`,
    };
  }

  if (flag === "canApprove" && options.amount !== undefined && options.amount !== null) {
    const effectiveLimit = user.approvalLimit ?? user.role.financialLimit;
    if (effectiveLimit !== null && effectiveLimit !== undefined && options.amount > effectiveLimit) {
      return {
        allowed: false,
        matchedRuleId: rule.id,
        reason: `Document amount (${options.amount.toLocaleString()} ETB) exceeds DoA ceiling (${effectiveLimit.toLocaleString()} ETB).`,
      };
    }
  }

  return {
    allowed: true,
    matchedRuleId: rule.id,
    ifOwnerScoped: rule.ifOwner,
    reason: `Granted by ${user.role.name} rule on ${docType} (Level ${permLevel}).`,
  };
}

/**
 * Retrieves active ERPNext-style User Data Scopes (row-level filters) for a user.
 * Returns null if the user is unrestricted (SysAdmin or no rules defined for allowDocType).
 */
export async function getUserDataScopeValues(
  userId: string | null | undefined,
  allowDocType: "Project" | "Department" | "WorkLocation" | "Store" | "CostCategory",
  applicableFor?: string
): Promise<string[] | null> {
  if (!userId) return [];

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      isActive: true,
      role: { select: { code: true, category: true } },
    },
  });
  if (!user || !user.isActive) return [];

  if (user.role.code === "ROLE_SYS_ADMIN" || user.role.category === "SYSTEM") {
    return null;
  }

  const scopes = await prisma.userDataScope.findMany({
    where: {
      userId,
      allowDocType,
      ...(applicableFor
        ? { OR: [{ applicableFor: null }, { applicableFor }] }
        : {}),
    },
    select: { forValue: true },
  });

  if (scopes.length === 0) return null;
  return scopes.map((s) => s.forValue);
}

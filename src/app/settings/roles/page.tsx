import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { canUserAccessRoute } from "@/lib/rbac";
import RBACClientView from "./RBACClientView";
import RolePermissionsStudio from "./RolePermissionsStudio";

export const dynamic = "force-dynamic";

function safeParseJson(val: unknown) {
  if (typeof val !== "string") return val;
  try {
    return JSON.parse(val);
  } catch {
    return val;
  }
}

export default async function RBACPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const accessCheck = canUserAccessRoute(session.user as any, "/settings/roles");
  if (!accessCheck.allowed) {
    redirect("/unauthorized?from=/settings/roles&module=SYSTEM");
  }

  const [
    rolesRaw,
    permissionsRaw,
    usersRaw,
    auditLogsRaw,
    workflowsRaw,
    delegationsRaw,
    docTypeRulesRaw,
    dataScopesRaw,
    roleProfilesRaw,
    projectsRaw,
    departmentsRaw,
    locationsRaw,
    storesRaw,
  ] = await Promise.all([
      prisma.role.findMany({
        include: {
          permissions: {
            select: {
              id: true,
              name: true,
              module: true,
              action: true,
            },
            orderBy: [{ module: "asc" }, { name: "asc" }],
          },
          users: {
            select: {
              id: true,
              username: true,
              firstName: true,
              lastName: true,
              email: true,
            },
            orderBy: { firstName: "asc" },
          },
          _count: {
            select: {
              users: true,
              permissions: true,
            },
          },
        },
        orderBy: [{ approvalLevel: "desc" }, { category: "asc" }, { name: "asc" }],
      }),
      prisma.permission.findMany({
        include: {
          roles: {
            select: {
              id: true,
              name: true,
              code: true,
              category: true,
            },
          },
          _count: {
            select: { roles: true },
          },
        },
        orderBy: [{ module: "asc" }, { action: "asc" }, { name: "asc" }],
      }),
      prisma.user.findMany({
        select: {
          id: true,
          username: true,
          firstName: true,
          lastName: true,
          email: true,
          isActive: true,
          role: {
            select: {
              id: true,
              name: true,
              code: true,
              category: true,
              financialLimit: true,
            },
          },
        },
        orderBy: [{ isActive: "desc" }, { firstName: "asc" }],
      }),
      prisma.auditLog.findMany({
        where: {
          entity: {
            in: [
              "Role",
              "Permission",
              "User",
              "SystemSecurity",
              "ApprovalWorkflowStep",
              "ApprovalWorkflowDefinition",
              "ApprovalDelegation",
            ],
          },
        },
        include: {
          user: {
            select: {
              username: true,
              firstName: true,
              lastName: true,
            },
          },
        },
        orderBy: { timestamp: "desc" },
        take: 100,
      }),
      prisma.approvalWorkflowDefinition.findMany({
        include: {
          steps: {
            orderBy: [{ stageOrder: "asc" }, { stepNumber: "asc" }],
          },
          delegations: true,
        },
        orderBy: [{ module: "asc" }, { title: "asc" }],
      }),
      prisma.approvalDelegation.findMany({
        include: {
          workflow: {
            select: {
              id: true,
              code: true,
              title: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
      prisma.docTypePermissionRule.findMany({
        include: {
          role: { select: { id: true, name: true, code: true, category: true } },
        },
        orderBy: [{ role: { approvalLevel: "desc" } }, { module: "asc" }, { docType: "asc" }, { permLevel: "asc" }],
      }),
      prisma.userDataScope.findMany({
        include: {
          user: { select: { id: true, username: true, firstName: true, lastName: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.roleProfile.findMany({
        orderBy: [{ category: "asc" }, { name: "asc" }],
      }),
      prisma.project.findMany({
        select: { id: true, code: true, name: true },
        orderBy: { code: "asc" },
      }),
      prisma.department.findMany({
        where: { isActive: true },
        select: { id: true, code: true, name: true },
        orderBy: { name: "asc" },
      }),
      prisma.workLocation.findMany({
        where: { isActive: true },
        select: { id: true, code: true, name: true },
        orderBy: { name: "asc" },
      }),
      prisma.store.findMany({
        select: { id: true, name: true, location: true },
        orderBy: { name: "asc" },
      }),
    ]);

  const initialAuditLogs = auditLogsRaw.map((log) => ({
    id: log.id,
    action: log.action,
    entity: log.entity,
    entityId: log.entityId,
    changes: safeParseJson(log.changes),
    timestamp: log.timestamp.toISOString(),
    user: log.user,
  }));

  const initialWorkflows = workflowsRaw.map((w) => ({
    id: w.id,
    code: w.code,
    title: w.title,
    module: w.module,
    targetEntity: w.entityType,
    description: w.description,
    isActive: w.isActive,
    steps: w.steps.map((s) => ({
      id: s.id,
      workflowId: s.workflowId,
      stepNumber: s.stepNumber,
      stepName: s.stepName,
      requiredRoleCode: s.requiredRoleCode,
      approvalLevel: s.approvalLevel,
      slaHours: s.slaHours,
      minAmount: s.minAmount ?? 0,
      maxAmount: s.maxAmount,
      allowRevision: s.allowRevision,
      allowDelegation: s.allowDelegation,
      isMandatory: s.isMandatory,
      workflow: { code: w.code, title: w.title },
    })),
    delegations: w.delegations.map((d) => ({
      ...d,
      startDate: d.startDate.toISOString(),
      endDate: d.endDate.toISOString(),
      createdAt: d.createdAt.toISOString(),
    })),
  }));

  const initialDelegations = delegationsRaw.map((d) => ({
    id: d.id,
    workflowId: d.workflowId,
    delegatorRole: d.delegatorRole,
    assigneeRole: d.assigneeRole,
    reason: d.reason,
    startDate: d.startDate.toISOString(),
    endDate: d.endDate.toISOString(),
    maxAmount: d.maxAmount,
    status: d.status,
    createdAt: d.createdAt.toISOString(),
    workflow: d.workflow,
  }));

  const initialDocTypeRules = docTypeRulesRaw.map((r) => ({
    id: r.id,
    roleId: r.roleId,
    roleName: r.role.name,
    roleCode: r.role.code,
    roleCategory: r.role.category,
    docType: r.docType,
    module: r.module,
    permLevel: r.permLevel,
    canSelect: r.canSelect,
    canRead: r.canRead,
    canWrite: r.canWrite,
    canCreate: r.canCreate,
    canDelete: r.canDelete,
    canSubmit: r.canSubmit,
    canCancel: r.canCancel,
    canAmend: r.canAmend,
    canReport: r.canReport,
    canExport: r.canExport,
    canImport: r.canImport,
    canPrint: r.canPrint,
    canEmail: r.canEmail,
    canShare: r.canShare,
    canApprove: r.canApprove,
    ifOwner: r.ifOwner,
  }));

  const initialDataScopes = dataScopesRaw.map((s) => ({
    id: s.id,
    userId: s.userId,
    userName: `${s.user.firstName} ${s.user.lastName}`.trim(),
    userUsername: s.user.username,
    allowDocType: s.allowDocType,
    forValue: s.forValue,
    forLabel: s.forLabel,
    applicableFor: s.applicableFor,
    isDefault: s.isDefault,
    createdBy: s.createdBy,
    createdAt: s.createdAt.toISOString(),
  }));

  const initialRoleProfiles = roleProfilesRaw.map((p) => {
    let roleIds: string[] = [];
    try {
      const parsed = JSON.parse(p.roleIdsJson);
      if (Array.isArray(parsed)) roleIds = parsed;
    } catch {}
    return {
      id: p.id,
      code: p.code,
      name: p.name,
      description: p.description,
      category: p.category,
      roleIds,
      primaryRoleId: p.primaryRoleId,
      isSystem: p.isSystem,
    };
  });

  return (
    <div className="p-4 sm:p-6 max-w-[1440px] mx-auto">
      <RolePermissionsStudio
        initialRoles={rolesRaw}
        initialPermissions={permissionsRaw}
        initialUsers={usersRaw}
        initialAuditLogs={initialAuditLogs}
        initialWorkflows={initialWorkflows}
        initialDelegations={initialDelegations}
        initialDocTypeRules={initialDocTypeRules}
        initialDataScopes={initialDataScopes}
        initialRoleProfiles={initialRoleProfiles}
        projects={projectsRaw}
        departments={departmentsRaw}
        locations={locationsRaw}
        stores={storesRaw.map((s) => ({ id: s.id, code: s.location || "STORE", name: s.name }))}
      />
    </div>
  );
}

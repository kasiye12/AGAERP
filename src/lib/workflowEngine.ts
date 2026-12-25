import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  buildConditionSummary,
  normalizeEntityType,
  StructuredConditionRule,
} from "./workflowCatalog";

export interface WorkflowActorContext {
  id: string;
  username: string;
  name: string;
  roleCode: string;
  roleName: string;
  approvalLevel: number;
  canApprove: boolean;
  canReject: boolean;
  canRequestRevision: boolean;
  canDelegate: boolean;
  canEscalate: boolean;
  financialLimit: number | null;
  department: string | null;
  jobTitle: string | null;
  isAdmin: boolean;
  managedProjectIds: string[];
  activeDelegations: Array<{
    id: string;
    workflowId: string | null;
    delegatorRole: string;
    assigneeRole: string;
    assigneeId: string;
    maxAmount: number | null;
  }>;
}

export interface WorkflowEvaluationContext {
  amount?: number | null;
  projectId?: string | null;
  projectName?: string | null;
  department?: string | null;
  category?: string | null;
  urgency?: string | null;
  days?: number | null;
  metadata?: Record<string, any>;
}

/**
 * Resolve full server-side actor identity, role capabilities, managed projects,
 * department, position, and active Delegation of Authority (DoA) proxies.
 */
export async function getWorkflowActor(): Promise<WorkflowActorContext> {
  const session = await getServerSession(authOptions);
  const sessionUser = session?.user as any;

  if (!sessionUser?.id && !sessionUser?.username) {
    return {
      id: "system-actor",
      username: "system",
      name: "System Governance",
      roleCode: "ROLE_SYS_ADMIN",
      roleName: "System Administrator",
      approvalLevel: 5,
      canApprove: true,
      canReject: true,
      canRequestRevision: true,
      canDelegate: true,
      canEscalate: true,
      financialLimit: null,
      department: "Executive",
      jobTitle: "System Administrator",
      isAdmin: true,
      managedProjectIds: [],
      activeDelegations: [],
    };
  }

  const dbUser = await prisma.user.findUnique({
    where: sessionUser.id ? { id: sessionUser.id } : { username: sessionUser.username },
    include: {
      role: true,
      projectsManaged: { select: { id: true } },
    },
  });

  if (!dbUser || !dbUser.isActive) {
    const fallbackRoleCode = sessionUser.roleCode || "ROLE_PMO_MGR";
    const isAdmin =
      fallbackRoleCode === "ROLE_SYS_ADMIN" ||
      String(sessionUser.role || "").toLowerCase().includes("administrator");
    return {
      id: sessionUser.id || "session-actor",
      username: sessionUser.username || "officer",
      name: sessionUser.name || "Authorized Officer",
      roleCode: fallbackRoleCode,
      roleName: sessionUser.role || "Authorized Officer",
      approvalLevel: isAdmin ? 5 : 3,
      canApprove: true,
      canReject: true,
      canRequestRevision: true,
      canDelegate: true,
      canEscalate: true,
      financialLimit: null,
      department: null,
      jobTitle: null,
      isAdmin,
      managedProjectIds: [],
      activeDelegations: [],
    };
  }

  const roleCode = dbUser.role.code || "ROLE_STAFF";
  const isAdmin =
    roleCode === "ROLE_SYS_ADMIN" ||
    dbUser.role.name.toLowerCase().includes("administrator");

  const now = new Date();
  const delegations = await prisma.approvalDelegation.findMany({
    where: {
      status: "ACTIVE",
      startDate: { lte: now },
      endDate: { gte: now },
      OR: [{ assigneeId: dbUser.id }, { assigneeRole: roleCode }],
    },
    select: {
      id: true,
      workflowId: true,
      delegatorRole: true,
      assigneeRole: true,
      assigneeId: true,
      maxAmount: true,
    },
  });

  return {
    id: dbUser.id,
    username: dbUser.username,
    name: `${dbUser.firstName} ${dbUser.lastName}`.trim() || dbUser.username,
    roleCode,
    roleName: dbUser.role.name,
    approvalLevel: isAdmin ? 5 : dbUser.role.approvalLevel,
    canApprove: isAdmin || dbUser.role.canApprove,
    canReject: isAdmin || dbUser.role.canReject,
    canRequestRevision: isAdmin || dbUser.role.canRequestRevision,
    canDelegate: isAdmin || dbUser.role.canDelegate,
    canEscalate: isAdmin || dbUser.role.canEscalate,
    financialLimit:
      dbUser.approvalLimit ?? dbUser.role.financialLimit ?? null,
    department: dbUser.department || null,
    jobTitle: dbUser.jobTitle || null,
    isAdmin,
    managedProjectIds: dbUser.projectsManaged.map((p) => p.id),
    activeDelegations: delegations,
  };
}

/**
 * Evaluate whether a workflow step's conditional rules match a specific transaction.
 */
export function evaluateStepConditions(
  step: {
    conditionType?: string | null;
    minAmount?: number | null;
    maxAmount?: number | null;
    projectIdsJson?: string | null;
    departmentsJson?: string | null;
    categoriesJson?: string | null;
    conditionExpression?: string | null;
  },
  context: WorkflowEvaluationContext
): { matched: boolean; reason: string } {
  const cType = step.conditionType || "ALWAYS";
  const amount = context.amount ?? 0;

  if (cType === "ALWAYS") {
    return { matched: true, reason: "Always Applies" };
  }

  // 1. Amount Range check (when AMOUNT_RANGE or COMPOSITE)
  if (cType === "AMOUNT_RANGE" || cType === "COMPOSITE") {
    const min = step.minAmount ?? 0;
    const max = step.maxAmount ?? null;
    if (amount < min) {
      return {
        matched: false,
        reason: `Skipped: amount ${amount.toLocaleString()} < min ${min.toLocaleString()} ETB`,
      };
    }
    if (max !== null && max !== undefined && amount > max) {
      return {
        matched: false,
        reason: `Skipped: amount ${amount.toLocaleString()} > max ${max.toLocaleString()} ETB`,
      };
    }
  }

  // 2. Project Filter check
  if (cType === "PROJECT" || cType === "COMPOSITE") {
    if (step.projectIdsJson) {
      try {
        const projectIds = JSON.parse(step.projectIdsJson) as string[];
        if (Array.isArray(projectIds) && projectIds.length > 0) {
          if (!context.projectId || !projectIds.includes(context.projectId)) {
            return {
              matched: false,
              reason: `Skipped: project outside configured step scope`,
            };
          }
        }
      } catch {}
    }
  }

  // 3. Department Filter check
  if (cType === "DEPARTMENT" || cType === "COMPOSITE") {
    if (step.departmentsJson) {
      try {
        const depts = JSON.parse(step.departmentsJson) as string[];
        if (Array.isArray(depts) && depts.length > 0) {
          const ctxDept = (context.department || "").toLowerCase();
          const hit = depts.some((d) => ctxDept.includes(d.toLowerCase()) || d.toLowerCase() === ctxDept);
          if (!hit) {
            return {
              matched: false,
              reason: `Skipped: department '${context.department || "N/A"}' not in [${depts.join(", ")}]`,
            };
          }
        }
      } catch {}
    }
  }

  // 4. Category / Document Sub-Type check
  if (cType === "CATEGORY" || cType === "COMPOSITE") {
    if (step.categoriesJson) {
      try {
        const cats = JSON.parse(step.categoriesJson) as string[];
        if (Array.isArray(cats) && cats.length > 0) {
          const ctxCat = (context.category || "").toLowerCase();
          const hit = cats.some((c) => ctxCat === c.toLowerCase() || ctxCat.includes(c.toLowerCase()));
          if (!hit) {
            return {
              matched: false,
              reason: `Skipped: category '${context.category || "N/A"}' not in [${cats.join(", ")}]`,
            };
          }
        }
      } catch {}
    }
  }

  // 5. Custom Expression rules ({ field, operator, value })
  if (step.conditionExpression) {
    try {
      const rules = JSON.parse(step.conditionExpression) as StructuredConditionRule[];
      if (Array.isArray(rules) && rules.length > 0) {
        for (const rule of rules) {
          const rawVal =
            rule.field === "amount"
              ? context.amount ?? 0
              : rule.field === "days"
              ? context.days ?? 0
              : rule.field === "department"
              ? context.department ?? ""
              : rule.field === "projectId"
              ? context.projectId ?? ""
              : rule.field === "urgency"
              ? context.urgency ?? ""
              : context.category ?? "";

          if (!evaluateSingleRule(rawVal, rule.operator, rule.value)) {
            return {
              matched: false,
              reason: `Skipped: rule (${rule.field} ${rule.operator} ${rule.value}) not met`,
            };
          }
        }
      }
    } catch {}
  }

  return { matched: true, reason: buildConditionSummary(step) };
}

function evaluateSingleRule(
  actual: string | number,
  op: StructuredConditionRule["operator"],
  expected: string
): boolean {
  const numActual = typeof actual === "number" ? actual : Number(actual);
  const numExpected = Number(expected);

  switch (op) {
    case "GT":
      return !isNaN(numActual) && !isNaN(numExpected) && numActual > numExpected;
    case "GTE":
      return !isNaN(numActual) && !isNaN(numExpected) && numActual >= numExpected;
    case "LT":
      return !isNaN(numActual) && !isNaN(numExpected) && numActual < numExpected;
    case "LTE":
      return !isNaN(numActual) && !isNaN(numExpected) && numActual <= numExpected;
    case "EQ":
      return String(actual).toLowerCase() === expected.toLowerCase();
    case "NEQ":
      return String(actual).toLowerCase() !== expected.toLowerCase();
    case "CONTAINS":
      return String(actual).toLowerCase().includes(expected.toLowerCase());
    case "IN":
      return expected
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .includes(String(actual).toLowerCase());
    default:
      return true;
  }
}

/**
 * Determine whether an actor is authorized to act on a pending approval instance step.
 */
export async function canActorExecuteStep(
  actor: WorkflowActorContext,
  step: {
    assigneeType: string;
    requiredRoleCode: string | null;
    assigneeUserId: string | null;
    assigneePosition: string | null;
    responsibleDepartment: string | null;
    managementLevel: number | null;
    approvalLevel: number;
    allowDelegation: boolean;
  },
  instanceContext: {
    workflowId?: string | null;
    projectId?: string | null;
    department?: string | null;
    amount?: number | null;
  }
): Promise<{ authorized: boolean; reason?: string; viaDelegation?: boolean }> {
  // System Administrators always have governance override clearance
  if (actor.isAdmin) {
    return { authorized: true };
  }

  // Check active DoA delegations matching role or workflow
  if (step.allowDelegation && step.requiredRoleCode) {
    const amt = instanceContext.amount ?? 0;
    const validDel = actor.activeDelegations.find(
      (d) =>
        d.delegatorRole === step.requiredRoleCode &&
        (d.workflowId === null || d.workflowId === instanceContext.workflowId) &&
        (d.maxAmount === null || amt <= d.maxAmount)
    );
    if (validDel) {
      return { authorized: true, viaDelegation: true };
    }
  }

  switch (step.assigneeType) {
    case "USER":
      if (step.assigneeUserId && actor.id === step.assigneeUserId) {
        return { authorized: true };
      }
      return {
        authorized: false,
        reason: `Step is assigned specifically to user ${step.assigneeUserId ? "account" : "designated officer"}.`,
      };

    case "POSITION": {
      const targetPos = (step.assigneePosition || "").toLowerCase();
      const actorTitle = (actor.jobTitle || actor.roleName || "").toLowerCase();
      if (targetPos && actorTitle && (actorTitle.includes(targetPos) || targetPos.includes(actorTitle))) {
        return { authorized: true };
      }
      return {
        authorized: false,
        reason: `Requires job position "${step.assigneePosition || "Designated Officer"}".`,
      };
    }

    case "DEPARTMENT_HEAD": {
      const targetDept = (step.responsibleDepartment || instanceContext.department || "").toLowerCase();
      const actorDept = (actor.department || "").toLowerCase();
      if (
        actor.canApprove &&
        (!targetDept || (actorDept && (actorDept.includes(targetDept) || targetDept.includes(actorDept))))
      ) {
        return { authorized: true };
      }
      return {
        authorized: false,
        reason: `Requires Department Approver for "${step.responsibleDepartment || instanceContext.department || "Originating Dept"}".`,
      };
    }

    case "PROJECT_MANAGER": {
      if (instanceContext.projectId) {
        const proj = await prisma.project.findUnique({
          where: { id: instanceContext.projectId },
          select: { managerId: true, name: true },
        });
        if (proj?.managerId === actor.id || actor.managedProjectIds.includes(instanceContext.projectId)) {
          return { authorized: true };
        }
      }
      if (actor.roleCode === "ROLE_PMO_MGR") {
        return { authorized: true };
      }
      return {
        authorized: false,
        reason: `Requires the assigned Project Manager (or ROLE_PMO_MGR).`,
      };
    }

    case "MANAGEMENT_LEVEL": {
      const reqTier = step.managementLevel || step.approvalLevel || 3;
      if (actor.canApprove && actor.approvalLevel >= reqTier) {
        return { authorized: true };
      }
      return {
        authorized: false,
        reason: `Requires Management Authority Tier L${reqTier} or higher (your tier is L${actor.approvalLevel}).`,
      };
    }

    case "ROLE":
    default: {
      if (step.requiredRoleCode && actor.roleCode === step.requiredRoleCode) {
        return { authorized: true };
      }
      // Also allow higher executive roles if they hold approval privilege >= step level?
      // Respect strict role match unless Admin or explicit Delegation
      return {
        authorized: false,
        reason: `Requires role ${step.requiredRoleCode} (your role is ${actor.roleCode}).`,
      };
    }
  }
}

/**
 * Snapshot current definition into ApprovalWorkflowVersion and increment currentVersion.
 */
export async function recordWorkflowVersionSnapshot(
  workflowId: string,
  changeSummary: string,
  actor?: { id?: string | null; name?: string | null }
): Promise<number> {
  const wf = await prisma.approvalWorkflowDefinition.findUnique({
    where: { id: workflowId },
    include: {
      steps: { orderBy: [{ stageOrder: "asc" }, { stepNumber: "asc" }] },
      versions: { orderBy: { versionNumber: "desc" }, take: 1 },
    },
  });

  if (!wf) throw new Error("Workflow definition not found.");

  const nextVersion = Math.max(wf.currentVersion || 1, wf.versions[0]?.versionNumber || 0) + 1;

  await prisma.$transaction([
    prisma.approvalWorkflowDefinition.update({
      where: { id: workflowId },
      data: { currentVersion: nextVersion },
    }),
    prisma.approvalWorkflowVersion.create({
      data: {
        workflowId,
        versionNumber: nextVersion,
        changeSummary,
        createdById: actor?.id || null,
        createdByName: actor?.name || "System Administrator",
        snapshotJson: {
          code: wf.code,
          module: wf.module,
          title: wf.title,
          description: wf.description,
          entityType: wf.entityType,
          documentCategory: wf.documentCategory,
          isActive: wf.isActive,
          slaHours: wf.slaHours,
          steps: wf.steps,
        } as any,
      },
    }),
  ]);

  return nextVersion;
}

/**
 * Start (or re-align if waiting without steps) a version-pinned workflow instance
 * whenever a document is submitted. Existing submitted instances preserve their
 * workflowVersion even if admins modify the workflow afterward.
 */
export async function startWorkflowForEntity(params: {
  entityType: string;
  entityId: string;
  entityRef?: string | null;
  entityTitle?: string | null;
  amount?: number | null;
  projectId?: string | null;
  projectName?: string | null;
  department?: string | null;
  documentCategory?: string | null;
  urgency?: string | null;
  days?: number | null;
  submittedById?: string | null;
  submittedByName?: string | null;
}): Promise<{
  instanceId: string | null;
  autoApproved: boolean;
  workflowVersion: number;
  activeStepCount: number;
}> {
  const norm = normalizeEntityType(params.entityType);

  // Check if a pinned instance already exists for this entity
  const existing = await prisma.approvalWorkflowInstance.findUnique({
    where: {
      entityType_entityId: {
        entityType: norm.entityType,
        entityId: params.entityId,
      },
    },
    include: { steps: true },
  });

  if (existing) {
    return {
      instanceId: existing.id,
      autoApproved: existing.status === "APPROVED",
      workflowVersion: existing.workflowVersion,
      activeStepCount: existing.steps.length,
    };
  }

  // Look up active workflow definition matching document type
  const definitions = await prisma.approvalWorkflowDefinition.findMany({
    where: {
      entityType: norm.entityType,
      isActive: true,
    },
    include: {
      steps: { orderBy: [{ stageOrder: "asc" }, { stepNumber: "asc" }] },
    },
    orderBy: { createdAt: "asc" },
  });

  // Choose category-specific active workflow first, otherwise default ("ALL")
  const def =
    definitions.find(
      (d) =>
        d.documentCategory &&
        d.documentCategory !== "ALL" &&
        params.documentCategory &&
        d.documentCategory.toLowerCase() === params.documentCategory.toLowerCase()
    ) ||
    definitions.find((d) => !d.documentCategory || d.documentCategory === "ALL") ||
    definitions[0];

  // Resolve project name if projectId supplied without name
  let projectName = params.projectName || null;
  if (params.projectId && !projectName) {
    const p = await prisma.project.findUnique({
      where: { id: params.projectId },
      select: { name: true },
    });
    projectName = p?.name || null;
  }

  if (!def || def.steps.length === 0) {
    // Admin disabled workflow or removed all steps -> auto-clear without hardcoding!
    const created = await prisma.approvalWorkflowInstance.create({
      data: {
        workflowId: def?.id || null,
        workflowCode: def?.code || norm.defaultCode,
        workflowTitle: def?.title || norm.label,
        workflowVersion: def?.currentVersion || 1,
        entityType: norm.entityType,
        entityId: params.entityId,
        entityRef: params.entityRef || null,
        entityTitle: params.entityTitle || norm.label,
        amount: params.amount ?? null,
        projectId: params.projectId || null,
        projectName,
        department: params.department || null,
        documentCategory: params.documentCategory || null,
        submittedById: params.submittedById || null,
        submittedByName: params.submittedByName || "Initiator",
        currentStage: 1,
        status: "APPROVED",
        completedAt: new Date(),
      },
    });

    await prisma.approvalActionLog.create({
      data: {
        instanceId: created.id,
        workflowVersion: created.workflowVersion,
        entityType: norm.entityType,
        entityId: params.entityId,
        entityTitle: params.entityTitle || params.entityRef || norm.label,
        stepNumber: 1,
        stepName: "Direct Clearance",
        action: "APPROVED",
        actorId: params.submittedById || "system",
        actorName: params.submittedByName || "Workflow Engine",
        actorRole: "SYSTEM",
        approvalLevel: 1,
        amount: params.amount ?? null,
        remarks: def
          ? "Auto-cleared: workflow currently has 0 active steps configured."
          : "Auto-cleared: no active approval workflow enabled for this document type.",
      },
    });

    await syncUnderlyingEntityStatus(norm.entityType, params.entityId, "APPROVED", {
      actorName: params.submittedByName || "System Engine",
    });

    return {
      instanceId: created.id,
      autoApproved: true,
      workflowVersion: created.workflowVersion,
      activeStepCount: 0,
    };
  }

  // Evaluate conditional rules on each step cleanly
  const evalCtx: WorkflowEvaluationContext = {
    amount: params.amount ?? 0,
    projectId: params.projectId,
    projectName,
    department: params.department,
    category: params.documentCategory,
    urgency: params.urgency,
    days: params.days,
  };

  const evaluatedSteps = def.steps.map((st) => ({
    step: st,
    evaluation: evaluateStepConditions(st, evalCtx),
  }));

  const matchedSteps = evaluatedSteps.filter((x) => x.evaluation.matched);

  // Determine ordered active stage numbers
  const activeStageOrders = Array.from(
    new Set(matchedSteps.map((x) => x.step.stageOrder))
  ).sort((a, b) => a - b);

  const firstStageOrder = activeStageOrders[0] ?? 1;
  const noActiveSteps = matchedSteps.length === 0;

  const instance = await prisma.approvalWorkflowInstance.create({
    data: {
      workflowId: def.id,
      workflowCode: def.code,
      workflowTitle: def.title,
      workflowVersion: def.currentVersion || 1,
      entityType: norm.entityType,
      entityId: params.entityId,
      entityRef: params.entityRef || null,
      entityTitle: params.entityTitle || params.entityRef || norm.label,
      amount: params.amount ?? null,
      projectId: params.projectId || null,
      projectName,
      department: params.department || null,
      documentCategory: params.documentCategory || null,
      submittedById: params.submittedById || null,
      submittedByName: params.submittedByName || "Initiator",
      currentStage: firstStageOrder,
      status: noActiveSteps ? "APPROVED" : "PENDING",
      completedAt: noActiveSteps ? new Date() : null,
      steps: {
        create: evaluatedSteps.map(({ step: s, evaluation }) => {
          const stepStatus = !evaluation.matched
            ? "SKIPPED"
            : s.stageOrder === firstStageOrder
            ? "PENDING"
            : "WAITING";

          return {
            stepNumber: s.stepNumber,
            stageOrder: s.stageOrder,
            executionMode: s.executionMode,
            parallelQuorum: s.parallelQuorum,
            stepName: s.stepName,
            assigneeType: s.assigneeType,
            requiredRoleCode: s.requiredRoleCode,
            assigneeUserId: s.assigneeUserId,
            assigneeUserName: s.assigneeUserName,
            assigneePosition: s.assigneePosition,
            responsibleDepartment: s.responsibleDepartment,
            managementLevel: s.managementLevel,
            approvalLevel: s.approvalLevel,
            isOptional: s.isOptional,
            isMandatory: s.isMandatory,
            allowRevision: s.allowRevision,
            allowDelegation: s.allowDelegation,
            slaHours: s.slaHours,
            conditionSummary: evaluation.reason,
            status: stepStatus,
            comments: !evaluation.matched ? evaluation.reason : null,
          };
        }),
      },
    },
  });

  await prisma.approvalActionLog.create({
    data: {
      instanceId: instance.id,
      workflowVersion: instance.workflowVersion,
      stageOrder: firstStageOrder,
      stepName: "Document Submission",
      entityType: norm.entityType,
      entityId: params.entityId,
      entityTitle: instance.entityTitle,
      stepNumber: 0,
      action: "SUBMITTED",
      actorId: params.submittedById || "system",
      actorName: params.submittedByName || "Initiator",
      actorRole: "INITIATOR",
      approvalLevel: 1,
      amount: params.amount ?? null,
      remarks: noActiveSteps
        ? `Submitted under ${def.code} v${instance.workflowVersion}; all conditional steps auto-skipped.`
        : `Submitted into ${def.title} (v${instance.workflowVersion}) • Stage 1 Pending`,
    },
  });

  if (noActiveSteps) {
    await syncUnderlyingEntityStatus(norm.entityType, params.entityId, "APPROVED", {
      actorName: params.submittedByName || "System Engine",
    });
  }

  return {
    instanceId: instance.id,
    autoApproved: noActiveSteps,
    workflowVersion: instance.workflowVersion,
    activeStepCount: matchedSteps.length,
  };
}

/**
 * Inspect an existing document record to hydrate workflow instance if none exists yet.
 */
export async function ensureWorkflowInstanceForEntity(
  entityTypeRaw: string,
  entityId: string
) {
  const norm = normalizeEntityType(entityTypeRaw);
  const existing = await prisma.approvalWorkflowInstance.findUnique({
    where: {
      entityType_entityId: {
        entityType: norm.entityType,
        entityId,
      },
    },
    include: {
      steps: { orderBy: [{ stageOrder: "asc" }, { stepNumber: "asc" }] },
    },
  });
  if (existing) return existing;

  const ctx = await extractEntityMetadata(norm.entityType, entityId);
  if (!ctx) return null;

  await startWorkflowForEntity({
    entityType: norm.entityType,
    entityId,
    entityRef: ctx.ref,
    entityTitle: ctx.title,
    amount: ctx.amount,
    projectId: ctx.projectId,
    projectName: ctx.projectName,
    department: ctx.department,
    documentCategory: ctx.category,
    urgency: ctx.urgency,
    days: ctx.days,
    submittedById: ctx.submittedById,
    submittedByName: ctx.submittedByName,
  });

  return prisma.approvalWorkflowInstance.findUnique({
    where: {
      entityType_entityId: {
        entityType: norm.entityType,
        entityId,
      },
    },
    include: {
      steps: { orderBy: [{ stageOrder: "asc" }, { stepNumber: "asc" }] },
    },
  });
}

async function extractEntityMetadata(entityType: string, entityId: string): Promise<{
  ref: string;
  title: string;
  amount: number | null;
  projectId: string | null;
  projectName: string | null;
  department: string | null;
  category: string | null;
  urgency?: string | null;
  days?: number | null;
  submittedById?: string | null;
  submittedByName?: string | null;
} | null> {
  switch (entityType) {
    case "PaymentCertificate": {
      const cert = await prisma.paymentCertificate.findUnique({
        where: { id: entityId },
        include: { subContractor: { include: { project: true } } },
      });
      if (!cert) return null;
      return {
        ref: cert.certificateNo,
        title: `${cert.certificateNo} - ${cert.subContractor.name}`,
        amount: Number(cert.amount),
        projectId: cert.subContractor.projectId,
        projectName: cert.subContractor.project.name,
        department: "Contracts & Commercial",
        category: "SUBCONTRACT_IPC",
      };
    }
    case "MaterialRequest": {
      const mr = await prisma.materialRequest.findUnique({
        where: { id: entityId },
        include: { project: true, requestor: true },
      });
      if (!mr) return null;
      return {
        ref: mr.requestNo,
        title: `${mr.requestNo} - ${mr.project?.name || "Store Request"}`,
        amount: null,
        projectId: mr.projectId,
        projectName: mr.project?.name || null,
        department: mr.requestor.department,
        category: mr.requestType || "GENERAL",
        submittedById: mr.requestorId,
        submittedByName: `${mr.requestor.firstName} ${mr.requestor.lastName}`,
      };
    }
    case "PurchaseRequisition": {
      const pr = await prisma.purchaseRequisition.findUnique({
        where: { id: entityId },
        include: { project: true, requestedBy: true, items: true },
      });
      if (!pr) return null;
      const estTotal = pr.items.reduce(
        (sum, it) => sum + Number(it.estimatedTotalPrice || 0),
        0
      );
      return {
        ref: pr.prNumber,
        title: `${pr.prNumber} - ${pr.purpose || pr.department}`,
        amount: estTotal,
        projectId: pr.projectId,
        projectName: pr.project?.name || null,
        department: pr.department,
        category: pr.urgency,
        urgency: pr.urgency,
        submittedById: pr.requestedById,
        submittedByName: `${pr.requestedBy.firstName} ${pr.requestedBy.lastName}`,
      };
    }
    case "PurchaseOrder": {
      const po = await prisma.purchaseOrder.findUnique({
        where: { id: entityId },
        include: { project: true, supplier: true },
      });
      if (!po) return null;
      return {
        ref: po.poNumber,
        title: `${po.poNumber} - ${po.supplier.name}`,
        amount: Number(po.totalAmount),
        projectId: po.projectId,
        projectName: po.project?.name || null,
        department: "Procurement",
        category: "MATERIAL",
      };
    }
    case "PaymentVoucher": {
      const pv = await prisma.paymentVoucher.findUnique({
        where: { id: entityId },
        include: { project: true },
      });
      if (!pv) return null;
      return {
        ref: pv.voucherNo,
        title: `${pv.voucherNo} - ${pv.payeeName}`,
        amount: Number(pv.netPayable || pv.totalInvoiceAmount),
        projectId: pv.projectId,
        projectName: pv.project?.name || null,
        department: "Finance & Accounts",
        category: pv.category,
        submittedByName: pv.preparedBy,
      };
    }
    case "NonInventoryPayment": {
      const nip = await prisma.nonInventoryPayment.findUnique({
        where: { id: entityId },
        include: { project: true },
      });
      if (!nip) return null;
      return {
        ref: nip.requestNo,
        title: `${nip.requestNo} - ${nip.title}`,
        amount: Number(nip.netPayable || nip.amount),
        projectId: nip.projectId,
        projectName: nip.project?.name || null,
        department: nip.department || nip.payeeDepartment || "General",
        category: nip.category,
        submittedByName: nip.requestedBy,
      };
    }
    case "PersonnelAction": {
      const pa = await prisma.personnelAction.findUnique({
        where: { id: entityId },
        include: { employee: true },
      });
      if (!pa) return null;
      return {
        ref: pa.actionNumber,
        title: `${pa.actionNumber} - ${pa.title}`,
        amount: Number(pa.transferAllowance || pa.newSalary || 0),
        projectId: pa.toProjectId || pa.fromProjectId || pa.employee.projectId,
        projectName: pa.toProjectName || pa.fromProjectName || null,
        department: pa.employee.department,
        category: pa.actionType,
        submittedByName: pa.requestedBy,
      };
    }
    case "LeaveRequest": {
      const lr = await prisma.leaveRequest.findUnique({
        where: { id: entityId },
        include: { employee: { include: { project: true } } },
      });
      if (!lr) return null;
      const days =
        Math.ceil(
          (new Date(lr.endDate).getTime() - new Date(lr.startDate).getTime()) /
            (1000 * 3600 * 24)
        ) + 1;
      return {
        ref: lr.certificateNo || lr.id.slice(0, 8),
        title: `${lr.employee.firstName} ${lr.employee.lastName} - ${lr.leaveType} (${days}d)`,
        amount: null,
        projectId: lr.employee.projectId,
        projectName: lr.employee.project?.name || null,
        department: lr.employee.department,
        category: lr.leaveType,
        days,
        submittedByName: `${lr.employee.firstName} ${lr.employee.lastName}`,
      };
    }
    case "EmployeeLoan": {
      const loan = await prisma.employeeLoan.findUnique({
        where: { id: entityId },
        include: { employee: true, project: true },
      });
      if (!loan) return null;
      return {
        ref: loan.loanNo,
        title: `${loan.loanNo} - ${loan.employee.firstName} ${loan.employee.lastName}`,
        amount: Number(loan.principalAmount),
        projectId: loan.projectId,
        projectName: loan.project?.name || null,
        department: loan.employee.department,
        category: loan.loanType,
      };
    }
    case "JobCard": {
      const job = await prisma.jobCard.findUnique({
        where: { id: entityId },
        include: { equipment: true, vehicle: true },
      });
      if (!job) return null;
      return {
        ref: job.jobNumber,
        title: `${job.jobNumber} - ${job.equipment?.name || job.vehicle?.plateNumber || "Equipment"}`,
        amount: Number(job.totalCost || 0),
        projectId: null,
        projectName: null,
        department: "Equipment & Plant",
        category: job.serviceType || "REGULAR",
      };
    }
    case "MedicalClaim": {
      const claim = await prisma.medicalClaim.findUnique({
        where: { id: entityId },
        include: { employee: { include: { project: true } } },
      });
      if (!claim) return null;
      return {
        ref: claim.claimNumber,
        title: `${claim.claimNumber} - ${claim.employee.firstName} ${claim.employee.lastName}`,
        amount: Number(claim.amountClaimed),
        projectId: claim.employee.projectId,
        projectName: claim.employee.project?.name || null,
        department: claim.employee.department,
        category: claim.claimType || "OSH",
      };
    }
    case "IctTicket": {
      const ticket = await prisma.ictTicket.findUnique({
        where: { id: entityId },
        include: { project: true, requester: true },
      });
      if (!ticket) return null;
      return {
        ref: ticket.ticketNumber,
        title: `${ticket.ticketNumber} - ${ticket.title}`,
        amount: null,
        projectId: ticket.projectId,
        projectName: ticket.project?.name || null,
        department: ticket.requester?.department || "ICT",
        category: ticket.category,
        urgency: ticket.priority,
      };
    }
    case "PerDiemClaim": {
      const pd = await prisma.perDiemClaim.findUnique({
        where: { id: entityId },
        include: { employee: true, project: true },
      });
      if (!pd) return null;
      return {
        ref: pd.claimNumber,
        title: `${pd.claimNumber} - ${pd.employee.firstName} ${pd.employee.lastName} (${pd.destination})`,
        amount: Number(pd.grossAmount),
        projectId: pd.projectId,
        projectName: pd.project?.name || null,
        department: pd.employee.department,
        category: Number(pd.distanceKm) > 25 ? "FIELD_MISSION" : "IN_CITY_LOCAL",
        days: pd.totalDays,
        submittedById: pd.employeeId,
        submittedByName: `${pd.employee.firstName} ${pd.employee.lastName}`,
      };
    }
    default:
      return null;
  }
}

/**
 * Execute a workflow action (APPROVE, SKIP, REJECT, RETURN, CANCEL, DELEGATE, ESCALATE, RESUBMIT)
 * with sequential & parallel progression, conditional/optional handling, and full version-locked logging.
 */
export async function executeWorkflowAction(params: {
  entityType: string;
  entityId: string;
  action: "APPROVE" | "SKIP" | "REJECT" | "RETURN" | "CANCEL" | "DELEGATE" | "ESCALATE" | "RESUBMIT";
  stepId?: string | null;
  comments?: string | null;
  targetRole?: string | null;
  targetLevel?: number | null;
  actorOverride?: WorkflowActorContext;
}): Promise<{
  success: boolean;
  message?: string;
  instanceStatus?: string;
  completed?: boolean;
}> {
  const actor = params.actorOverride || (await getWorkflowActor());
  const norm = normalizeEntityType(params.entityType);

  let instance = await ensureWorkflowInstanceForEntity(norm.entityType, params.entityId);
  if (!instance) {
    return { success: false, message: `${norm.label} record not found.` };
  }

  // Handle RESUBMIT on RETURNED documents cleanly on the pinned version instance
  if (params.action === "RESUBMIT") {
    const ordered = [...instance.steps].sort(
      (a, b) => a.stageOrder - b.stageOrder || a.stepNumber - b.stepNumber
    );
    const activeSteps = ordered.filter(
      (s) => !s.conditionSummary?.startsWith("Skipped:")
    );
    const firstStage = activeSteps[0]?.stageOrder ?? 1;

    await prisma.$transaction(async (tx) => {
      for (const s of ordered) {
        const isCondSkipped = s.conditionSummary?.startsWith("Skipped:");
        await tx.approvalInstanceStep.update({
          where: { id: s.id },
          data: {
            status: isCondSkipped ? "SKIPPED" : s.stageOrder === firstStage ? "PENDING" : "WAITING",
            actedById: null,
            actedByName: null,
            actedByRole: null,
            actedAt: null,
            comments: isCondSkipped ? s.comments : null,
          },
        });
      }
      await tx.approvalWorkflowInstance.update({
        where: { id: instance!.id },
        data: {
          currentStage: firstStage,
          status: activeSteps.length === 0 ? "APPROVED" : "PENDING",
          completedAt: activeSteps.length === 0 ? new Date() : null,
        },
      });
      await tx.approvalActionLog.create({
        data: {
          instanceId: instance!.id,
          workflowVersion: instance!.workflowVersion,
          stageOrder: firstStage,
          stepName: "Resubmission",
          entityType: norm.entityType,
          entityId: params.entityId,
          entityTitle: instance!.entityTitle,
          stepNumber: 0,
          action: "SUBMITTED",
          actorId: actor.id,
          actorName: actor.name,
          actorRole: actor.roleCode,
          approvalLevel: actor.approvalLevel,
          amount: instance!.amount,
          remarks: params.comments || "Resubmitted after revision request",
        },
      });
    });

    await syncUnderlyingEntityStatus(
      norm.entityType,
      params.entityId,
      activeSteps.length === 0 ? "APPROVED" : "PENDING",
      { actorName: actor.name }
    );
    return { success: true, instanceStatus: "PENDING", completed: false };
  }

  // Handle DELEGATE / ESCALATE without terminating the step
  if (params.action === "DELEGATE" || params.action === "ESCALATE") {
    const pendingSteps = instance.steps.filter((s) => s.status === "PENDING");
    const targetStep =
      (params.stepId ? pendingSteps.find((s) => s.id === params.stepId) : pendingSteps[0]) ||
      pendingSteps[0];

    if (params.action === "DELEGATE" && params.targetRole && targetStep) {
      await prisma.approvalInstanceStep.update({
        where: { id: targetStep.id },
        data: {
          requiredRoleCode: params.targetRole,
          assigneeType: "ROLE",
        },
      });
    } else if (params.action === "ESCALATE" && params.targetLevel && targetStep) {
      await prisma.approvalInstanceStep.update({
        where: { id: targetStep.id },
        data: {
          approvalLevel: params.targetLevel,
          managementLevel: params.targetLevel,
          assigneeType: "MANAGEMENT_LEVEL",
        },
      });
    }

    await prisma.approvalActionLog.create({
      data: {
        instanceId: instance.id,
        workflowVersion: instance.workflowVersion,
        stageOrder: targetStep?.stageOrder || instance.currentStage,
        stepName: targetStep?.stepName || "Stage Review",
        entityType: norm.entityType,
        entityId: params.entityId,
        entityTitle: instance.entityTitle,
        stepNumber: targetStep?.stepNumber || 1,
        action: params.action === "DELEGATE" ? "DELEGATED" : "ESCALATED",
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.roleCode,
        approvalLevel: params.targetLevel || actor.approvalLevel,
        amount: instance.amount,
        remarks:
          params.action === "DELEGATE"
            ? `Delegated to ${params.targetRole}. ${params.comments || ""}`
            : `Escalated to Tier L${params.targetLevel}. ${params.comments || ""}`,
      },
    });

    return {
      success: true,
      message:
        params.action === "DELEGATE"
          ? `Step reassigned to ${params.targetRole}.`
          : `Step escalated to Tier L${params.targetLevel}.`,
      instanceStatus: instance.status,
    };
  }

  // Identify currently PENDING steps in active stage
  const pendingInStage = instance.steps.filter(
    (s) => s.status === "PENDING" && s.stageOrder === instance!.currentStage
  );

  if (pendingInStage.length === 0) {
    if (instance.status === "APPROVED") {
      return { success: false, message: "This document has already completed all workflow approvals." };
    }
    return {
      success: false,
      message: `Document is currently ${instance.status} with no active pending step.`,
    };
  }

  // Find candidate step matching actor (or explicit stepId)
  let targetStep = params.stepId
    ? pendingInStage.find((s) => s.id === params.stepId)
    : undefined;

  if (!targetStep) {
    // Prefer a step the actor is authorized to sign (especially important in PARALLEL stages!)
    for (const candidate of pendingInStage) {
      const check = await canActorExecuteStep(actor, candidate, {
        workflowId: instance.workflowId,
        projectId: instance.projectId,
        department: instance.department,
        amount: instance.amount,
      });
      if (check.authorized) {
        targetStep = candidate;
        break;
      }
    }
  }

  if (!targetStep) {
    const firstPending = pendingInStage[0];
    const check = await canActorExecuteStep(actor, firstPending, {
      workflowId: instance.workflowId,
      projectId: instance.projectId,
      department: instance.department,
      amount: instance.amount,
    });
    return {
      success: false,
      message:
        check.reason ||
        `You are not authorized to act on "${firstPending.stepName}" (${firstPending.assigneeType}).`,
    };
  }

  // Verify authorization on explicit stepId
  const authCheck = await canActorExecuteStep(actor, targetStep, {
    workflowId: instance.workflowId,
    projectId: instance.projectId,
    department: instance.department,
    amount: instance.amount,
  });
  if (!authCheck.authorized) {
    return {
      success: false,
      message: authCheck.reason || "Unauthorized for this approval step.",
    };
  }

  // Four-Eyes Segregation of Duties: block self-approval unless overridden by System Admin
  if (
    params.action === "APPROVE" &&
    !actor.isAdmin &&
    instance.submittedById &&
    instance.submittedById === actor.id &&
    instance.workflowId
  ) {
    const wfPolicy = await prisma.approvalWorkflowDefinition.findUnique({
      where: { id: instance.workflowId },
      select: { blockSelfApproval: true },
    });
    if (wfPolicy?.blockSelfApproval !== false) {
      return {
        success: false,
        message: "Four-Eyes Policy Violation: You cannot approve a document you submitted yourself.",
      };
    }
  }

  // Enforce mandatory comment/remark when configured on the workflow step
  if (
    (params.action === "APPROVE" || params.action === "REJECT" || params.action === "RETURN") &&
    instance.workflowId
  ) {
    const stepDef = await prisma.approvalWorkflowStep.findFirst({
      where: { workflowId: instance.workflowId, stepNumber: targetStep.stepNumber },
      select: { requireComment: true },
    });
    if (stepDef?.requireComment && !(params.comments || "").trim()) {
      return {
        success: false,
        message: `A written remark/justification is mandatory before executing "${params.action}" on "${targetStep.stepName}".`,
      };
    }
  }

  if (params.action === "SKIP" && !targetStep.isOptional) {
    return {
      success: false,
      message: `Step "${targetStep.stepName}" is mandatory and cannot be skipped.`,
    };
  }

  // Terminal / Rollback outcomes (REJECT, RETURN, CANCEL)
  if (params.action === "REJECT" || params.action === "RETURN" || params.action === "CANCEL") {
    const mappedStepStatus =
      params.action === "REJECT"
        ? "REJECTED"
        : params.action === "RETURN"
        ? "RETURNED"
        : "CANCELLED";

    const logAction =
      params.action === "REJECT"
        ? "REJECTED"
        : params.action === "RETURN"
        ? "RETURNED"
        : "CANCELLED";

    await prisma.$transaction(async (tx) => {
      await tx.approvalInstanceStep.update({
        where: { id: targetStep!.id },
        data: {
          status: mappedStepStatus,
          actedById: actor.id,
          actedByName: actor.name,
          actedByRole: actor.roleCode,
          actedAt: new Date(),
          comments: params.comments || null,
        },
      });

      // Mark peer waiting/pending steps as CANCELLED/WAITING depending on outcome
      if (params.action === "REJECT" || params.action === "CANCEL") {
        await tx.approvalInstanceStep.updateMany({
          where: {
            instanceId: instance!.id,
            id: { not: targetStep!.id },
            status: { in: ["PENDING", "WAITING"] },
          },
          data: { status: "CANCELLED" },
        });
      }

      await tx.approvalWorkflowInstance.update({
        where: { id: instance!.id },
        data: {
          status: mappedStepStatus,
          completedAt: params.action === "RETURN" ? null : new Date(),
        },
      });

      await tx.approvalActionLog.create({
        data: {
          instanceId: instance!.id,
          workflowVersion: instance!.workflowVersion,
          stageOrder: targetStep!.stageOrder,
          stepName: targetStep!.stepName,
          entityType: norm.entityType,
          entityId: params.entityId,
          entityTitle: instance!.entityTitle,
          stepNumber: targetStep!.stepNumber,
          action: logAction,
          actorId: actor.id,
          actorName: actor.name,
          actorRole: actor.roleCode,
          approvalLevel: actor.approvalLevel,
          amount: instance!.amount,
          remarks: params.comments || `${logAction} at ${targetStep!.stepName}`,
        },
      });
    });

    await syncUnderlyingEntityStatus(norm.entityType, params.entityId, mappedStepStatus, {
      actorName: actor.name,
      remarks: params.comments || undefined,
    });

    return {
      success: true,
      instanceStatus: mappedStepStatus,
      completed: params.action !== "RETURN",
      message: `${instance.entityRef || instance.entityTitle} marked ${mappedStepStatus}.`,
    };
  }

  // APPROVE or SKIP step -> evaluate Sequential / Parallel Stage completion!
  const stepNewStatus = params.action === "SKIP" ? "SKIPPED" : "APPROVED";
  const logAction = params.action === "SKIP" ? "SKIPPED" : "APPROVED";

  await prisma.approvalInstanceStep.update({
    where: { id: targetStep.id },
    data: {
      status: stepNewStatus,
      actedById: actor.id,
      actedByName: actor.name,
      actedByRole: actor.roleCode,
      actedAt: new Date(),
      comments: params.comments || (params.action === "SKIP" ? "Optional step skipped" : "Approved"),
    },
  });

  await prisma.approvalActionLog.create({
    data: {
      instanceId: instance.id,
      workflowVersion: instance.workflowVersion,
      stageOrder: targetStep.stageOrder,
      stepName: targetStep.stepName,
      entityType: norm.entityType,
      entityId: params.entityId,
      entityTitle: instance.entityTitle,
      stepNumber: targetStep.stepNumber,
      action: logAction,
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.roleCode,
      approvalLevel: actor.approvalLevel,
      amount: instance.amount,
      remarks:
        params.comments ||
        `${targetStep.stepName} (${logAction}${authCheck.viaDelegation ? " via DoA Delegation" : ""})`,
    },
  });

  // Reload stage steps to check parallel/sequential advancement
  const updatedSteps = await prisma.approvalInstanceStep.findMany({
    where: { instanceId: instance.id },
    orderBy: [{ stageOrder: "asc" }, { stepNumber: "asc" }],
  });

  const currentStageSteps = updatedSteps.filter(
    (s) => s.stageOrder === instance!.currentStage
  );

  const isParallelAny =
    targetStep.executionMode === "PARALLEL" && targetStep.parallelQuorum === "ANY";

  let stageSatisfied = false;
  if (isParallelAny) {
    stageSatisfied = currentStageSteps.some(
      (s) => s.status === "APPROVED" || s.status === "SKIPPED"
    );
    if (stageSatisfied) {
      // Skip remaining pending parallel peers when ANY quorum succeeds
      const remainingPeers = currentStageSteps.filter((s) => s.status === "PENDING");
      if (remainingPeers.length > 0) {
        await prisma.approvalInstanceStep.updateMany({
          where: { id: { in: remainingPeers.map((p) => p.id) } },
          data: {
            status: "SKIPPED",
            comments: "Auto-completed by Parallel (ANY) Quorum",
          },
        });
      }
    }
  } else {
    // SEQUENTIAL or PARALLEL (ALL) -> all steps in stage must be APPROVED or SKIPPED
    stageSatisfied = currentStageSteps.every(
      (s) => s.status === "APPROVED" || s.status === "SKIPPED"
    );
  }

  if (!stageSatisfied) {
    // Still waiting for parallel co-approvers in the same stage
    await prisma.approvalWorkflowInstance.update({
      where: { id: instance.id },
      data: { status: "IN_PROGRESS" },
    });

    await syncUnderlyingEntityStatus(norm.entityType, params.entityId, "IN_PROGRESS", {
      actorName: actor.name,
      remarks: params.comments || undefined,
    });

    const remainingCount = currentStageSteps.filter((s) => s.status === "PENDING").length;
    return {
      success: true,
      instanceStatus: "IN_PROGRESS",
      completed: false,
      message: `${targetStep.stepName} signed. Awaiting ${remainingCount} parallel approval(s) in Stage ${instance.currentStage}.`,
    };
  }

  // Advance to next waiting stage
  const waitingSteps = updatedSteps.filter((s) => s.status === "WAITING");
  const nextStageOrder =
    waitingSteps.length > 0
      ? Math.min(...waitingSteps.map((s) => s.stageOrder))
      : null;

  if (nextStageOrder !== null) {
    await prisma.$transaction([
      prisma.approvalInstanceStep.updateMany({
        where: {
          instanceId: instance.id,
          stageOrder: nextStageOrder,
          status: "WAITING",
        },
        data: { status: "PENDING" },
      }),
      prisma.approvalWorkflowInstance.update({
        where: { id: instance.id },
        data: {
          currentStage: nextStageOrder,
          status: "IN_PROGRESS",
        },
      }),
    ]);

    await syncUnderlyingEntityStatus(norm.entityType, params.entityId, "IN_PROGRESS", {
      actorName: actor.name,
      remarks: params.comments || undefined,
    });

    return {
      success: true,
      instanceStatus: "IN_PROGRESS",
      completed: false,
      message: `Stage ${instance.currentStage} cleared. Advanced to Stage ${nextStageOrder}.`,
    };
  }

  // All stages complete -> Final Workflow Approval!
  await prisma.approvalWorkflowInstance.update({
    where: { id: instance.id },
    data: {
      status: "APPROVED",
      completedAt: new Date(),
    },
  });

  await syncUnderlyingEntityStatus(norm.entityType, params.entityId, "APPROVED", {
    actorName: actor.name,
    remarks: params.comments || undefined,
  });

  return {
    success: true,
    instanceStatus: "APPROVED",
    completed: true,
    message: `All workflow stages completed. ${instance.entityRef || instance.entityTitle} is fully APPROVED.`,
  };
}

/**
 * Synchronize underlying ERP module document status and domain side-effects when workflow state changes.
 */
export async function syncUnderlyingEntityStatus(
  entityType: string,
  entityId: string,
  outcome: string, // PENDING | IN_PROGRESS | APPROVED | REJECTED | RETURNED | CANCELLED
  meta: { actorName?: string; remarks?: string } = {}
) {
  const actorName = meta.actorName || "Authorized Officer";

  switch (entityType) {
    case "PaymentCertificate": {
      const status =
        outcome === "RETURNED"
          ? "REVISION_REQUESTED"
          : outcome === "PENDING" || outcome === "IN_PROGRESS"
          ? "PENDING"
          : outcome;
      await prisma.paymentCertificate.update({
        where: { id: entityId },
        data: { status },
      });
      break;
    }

    case "MaterialRequest": {
      const status =
        outcome === "PENDING"
          ? "PENDING_PM"
          : outcome === "IN_PROGRESS"
          ? "PENDING_FINANCE"
          : outcome === "RETURNED"
          ? "DRAFT"
          : outcome;
      await prisma.materialRequest.update({
        where: { id: entityId },
        data: { status },
      });
      break;
    }

    case "PurchaseRequisition": {
      const status =
        outcome === "PENDING" || outcome === "IN_PROGRESS"
          ? "PENDING_APPROVAL"
          : outcome === "RETURNED"
          ? "DRAFT"
          : outcome;
      await prisma.purchaseRequisition.update({
        where: { id: entityId },
        data: {
          status,
          ...(meta.remarks ? { approvalRemarks: meta.remarks } : {}),
        },
      });
      break;
    }

    case "PurchaseOrder": {
      const status =
        outcome === "PENDING" || outcome === "IN_PROGRESS"
          ? "PENDING"
          : outcome === "RETURNED"
          ? "DRAFT"
          : outcome === "REJECTED"
          ? "CANCELLED"
          : outcome;
      await prisma.purchaseOrder.update({
        where: { id: entityId },
        data: { status },
      });
      break;
    }

    case "PaymentVoucher": {
      const status =
        outcome === "PENDING"
          ? "DRAFT"
          : outcome === "IN_PROGRESS"
          ? "AUDITED"
          : outcome === "RETURNED"
          ? "DRAFT"
          : outcome === "REJECTED"
          ? "CANCELLED"
          : outcome;
      await prisma.paymentVoucher.update({
        where: { id: entityId },
        data: {
          status,
          ...(outcome === "IN_PROGRESS" ? { auditedBy: actorName } : {}),
          ...(outcome === "APPROVED" ? { approvedBy: actorName } : {}),
        },
      });
      break;
    }

    case "NonInventoryPayment": {
      const status =
        outcome === "PENDING"
          ? "PENDING_AUDIT"
          : outcome === "IN_PROGRESS"
          ? "PENDING_APPROVAL"
          : outcome === "APPROVED"
          ? "APPROVED"
          : outcome === "RETURNED"
          ? "DRAFT"
          : outcome === "REJECTED"
          ? "REJECTED"
          : "CANCELLED";
      await prisma.nonInventoryPayment.update({
        where: { id: entityId },
        data: {
          status,
          ...(outcome === "IN_PROGRESS" ? { auditedBy: actorName, auditedAt: new Date() } : {}),
          ...(outcome === "APPROVED" ? { approvedBy: actorName, approvedAt: new Date() } : {}),
        },
      });
      break;
    }

    case "PersonnelAction": {
      const existingPa = await prisma.personnelAction.findUnique({
        where: { id: entityId },
      });
      if (!existingPa) break;

      const status =
        outcome === "PENDING" || outcome === "IN_PROGRESS"
          ? "PENDING"
          : outcome === "RETURNED"
          ? "REVISION_REQUESTED"
          : outcome;

      await prisma.$transaction(async (tx) => {
        await tx.personnelAction.update({
          where: { id: entityId },
          data: {
            status,
            ...(outcome === "APPROVED"
              ? { approvedBy: actorName, approvedAt: new Date() }
              : {}),
          },
        });

        // Apply HR mobility effects strictly upon final workflow approval
        if (outcome === "APPROVED" && existingPa.status !== "APPROVED") {
          if (
            existingPa.actionType === "TRANSFER_EMPLOYEE" ||
            existingPa.actionType === "BULK_TRANSFER"
          ) {
            await tx.employee.update({
              where: { id: existingPa.employeeId },
              data: {
                location: existingPa.toLocation || existingPa.toProjectName || undefined,
                ...(existingPa.toProjectId ? { projectId: existingPa.toProjectId } : {}),
                transferCount: { increment: 1 },
              },
            });
          } else if (existingPa.actionType === "PROMOTE_EMPLOYEE") {
            await tx.employee.update({
              where: { id: existingPa.employeeId },
              data: {
                ...(existingPa.newPosition ? { position: existingPa.newPosition } : {}),
                ...(existingPa.newSalary ? { basicSalary: existingPa.newSalary } : {}),
              },
            });
          } else if (existingPa.actionType === "CANCELLATION_REQUEST") {
            await tx.employee.update({
              where: { id: existingPa.employeeId },
              data: { status: "TERMINATED" },
            });
          }
        }
      });
      break;
    }

    case "LeaveRequest": {
      const status =
        outcome === "PENDING" || outcome === "IN_PROGRESS"
          ? "PENDING"
          : outcome === "RETURNED"
          ? "REVISION_REQUESTED"
          : outcome;

      const lr = await prisma.leaveRequest.update({
        where: { id: entityId },
        data: {
          status,
          ...(outcome === "APPROVED" || outcome === "REJECTED"
            ? { reviewedBy: actorName, reviewedAt: new Date() }
            : {}),
          ...(meta.remarks ? { remarks: meta.remarks } : {}),
        },
      });

      if (outcome === "APPROVED") {
        const now = new Date();
        if (now >= lr.startDate && now <= lr.endDate) {
          await prisma.employee.update({
            where: { id: lr.employeeId },
            data: { status: "ON_LEAVE" },
          });
        }
      }
      break;
    }

    case "EmployeeLoan": {
      const status =
        outcome === "PENDING" || outcome === "RETURNED"
          ? ("PENDING" as const)
          : outcome === "IN_PROGRESS"
          ? ("REVIEWED" as const)
          : outcome === "APPROVED"
          ? ("APPROVED" as const)
          : ("REJECTED" as const);
      await prisma.employeeLoan.update({
        where: { id: entityId },
        data: {
          status,
          ...(outcome === "IN_PROGRESS" ? { reviewedBy: actorName, reviewedAt: new Date() } : {}),
          ...(outcome === "APPROVED" ? { approvedBy: actorName, approvedAt: new Date() } : {}),
          ...(outcome === "REJECTED" ? { rejectionReason: meta.remarks || "Declined" } : {}),
        },
      });
      break;
    }

    case "JobCard": {
      const status =
        outcome === "PENDING"
          ? "OPEN"
          : outcome === "IN_PROGRESS"
          ? "IN_PROGRESS"
          : outcome === "APPROVED"
          ? "COMPLETED"
          : outcome === "RETURNED"
          ? "OPEN"
          : "CANCELLED";
      await prisma.jobCard.update({
        where: { id: entityId },
        data: { status },
      });
      break;
    }

    case "MedicalClaim": {
      const claim = await prisma.medicalClaim.findUnique({ where: { id: entityId } });
      const status =
        outcome === "PENDING" || outcome === "IN_PROGRESS" || outcome === "RETURNED"
          ? "SUBMITTED"
          : outcome === "CANCELLED"
          ? "REJECTED"
          : outcome;
      await prisma.medicalClaim.update({
        where: { id: entityId },
        data: {
          status,
          ...(outcome === "APPROVED" && claim ? { amountApproved: claim.amountClaimed } : {}),
        },
      });
      break;
    }

    case "IctTicket": {
      const status =
        outcome === "PENDING"
          ? "NEW"
          : outcome === "IN_PROGRESS"
          ? "ASSIGNED"
          : outcome === "APPROVED"
          ? "IN_PROGRESS"
          : outcome === "RETURNED"
          ? "NEW"
          : "REJECTED";
      await prisma.ictTicket.update({
        where: { id: entityId },
        data: {
          status,
          ...(outcome !== "RETURNED" ? { assignedAt: new Date(), assignedToName: actorName } : {}),
        },
      });
      break;
    }

    case "PerDiemClaim": {
      const status =
        outcome === "PENDING" || outcome === "IN_PROGRESS"
          ? "PENDING"
          : outcome === "APPROVED"
          ? "APPROVED"
          : outcome === "RETURNED"
          ? "PENDING"
          : outcome === "CANCELLED"
          ? "CANCELLED"
          : "REJECTED";

      await prisma.perDiemClaim.update({
        where: { id: entityId },
        data: {
          status,
          ...(outcome === "APPROVED"
            ? { approvedBy: actorName, approvedAt: new Date() }
            : {}),
          ...(meta.remarks ? { remarks: meta.remarks } : {}),
        },
      });
      break;
    }
  }
}

/**
 * Retrieve complete workflow state (pinned instance OR current definition preview + logs + permissions)
 * for display inside WorkflowHistoryModal and Approvals Command Center.
 */
export async function getWorkflowTrackingDetails(entityTypeRaw: string, entityId: string) {
  const norm = normalizeEntityType(entityTypeRaw);
  const [instance, definition, logs] = await Promise.all([
    prisma.approvalWorkflowInstance.findUnique({
      where: {
        entityType_entityId: {
          entityType: norm.entityType,
          entityId,
        },
      },
      include: {
        steps: { orderBy: [{ stageOrder: "asc" }, { stepNumber: "asc" }] },
      },
    }),
    prisma.approvalWorkflowDefinition.findFirst({
      where: { entityType: norm.entityType, isActive: true },
      include: {
        steps: { orderBy: [{ stageOrder: "asc" }, { stepNumber: "asc" }] },
      },
    }),
    prisma.approvalActionLog.findMany({
      where: {
        entityId,
        OR: [
          { entityType: norm.entityType },
          { entityType: norm.shortTab },
          { entityType: entityTypeRaw },
        ],
      },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  return {
    instance,
    definition,
    latestDefinitionVersion: definition?.currentVersion || 1,
    logs,
  };
}

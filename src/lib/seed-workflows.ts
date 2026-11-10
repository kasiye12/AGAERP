import { prisma } from "./prisma";
import { CANONICAL_WORKFLOWS } from "./rbac-defaults";

const ROLE_PRIVILEGE_UPDATES: Record<
  string,
  {
    approvalLevel: number;
    canApprove: boolean;
    canReject: boolean;
    canRequestRevision: boolean;
    canDelegate: boolean;
    canEscalate: boolean;
    departmentScope: string;
    financialLimit: number | null;
  }
> = {
  ROLE_SYS_ADMIN: {
    approvalLevel: 5,
    canApprove: true,
    canReject: true,
    canRequestRevision: true,
    canDelegate: true,
    canEscalate: true,
    departmentScope: "ALL",
    financialLimit: null,
  },
  ROLE_FIN_DIR: {
    approvalLevel: 5,
    canApprove: true,
    canReject: true,
    canRequestRevision: true,
    canDelegate: true,
    canEscalate: true,
    departmentScope: "FINANCE",
    financialLimit: null,
  },
  ROLE_COMM_DIR: {
    approvalLevel: 4,
    canApprove: true,
    canReject: true,
    canRequestRevision: true,
    canDelegate: true,
    canEscalate: true,
    departmentScope: "COMMERCIAL",
    financialLimit: 12000000,
  },
  ROLE_PMO_MGR: {
    approvalLevel: 3,
    canApprove: true,
    canReject: true,
    canRequestRevision: true,
    canDelegate: true,
    canEscalate: true,
    departmentScope: "ENGINEERING",
    financialLimit: 5000000,
  },
  ROLE_CON_MGR: {
    approvalLevel: 3,
    canApprove: true,
    canReject: true,
    canRequestRevision: true,
    canDelegate: true,
    canEscalate: true,
    departmentScope: "COMMERCIAL",
    financialLimit: 5000000,
  },
  ROLE_PRC_MGR: {
    approvalLevel: 3,
    canApprove: true,
    canReject: true,
    canRequestRevision: true,
    canDelegate: true,
    canEscalate: true,
    departmentScope: "PROCUREMENT",
    financialLimit: 2000000,
  },
  ROLE_EQP_DIR: {
    approvalLevel: 4,
    canApprove: true,
    canReject: true,
    canRequestRevision: true,
    canDelegate: true,
    canEscalate: true,
    departmentScope: "EQUIPMENT",
    financialLimit: 2000000,
  },
  ROLE_HRM_DIR: {
    approvalLevel: 3,
    canApprove: true,
    canReject: true,
    canRequestRevision: true,
    canDelegate: true,
    canEscalate: true,
    departmentScope: "HR",
    financialLimit: 1000000,
  },
  ROLE_SCM_MGR: {
    approvalLevel: 3,
    canApprove: true,
    canReject: true,
    canRequestRevision: true,
    canDelegate: true,
    canEscalate: true,
    departmentScope: "WAREHOUSE",
    financialLimit: 500000,
  },
  ROLE_HSE_MGR: {
    approvalLevel: 3,
    canApprove: true,
    canReject: true,
    canRequestRevision: true,
    canDelegate: true,
    canEscalate: false,
    departmentScope: "HSE",
    financialLimit: 500000,
  },
  ROLE_FIN_ACC: {
    approvalLevel: 2,
    canApprove: true,
    canReject: true,
    canRequestRevision: true,
    canDelegate: false,
    canEscalate: true,
    departmentScope: "FINANCE",
    financialLimit: 500000,
  },
  ROLE_ENG_RES: {
    approvalLevel: 2,
    canApprove: true,
    canReject: true,
    canRequestRevision: true,
    canDelegate: false,
    canEscalate: true,
    departmentScope: "ENGINEERING",
    financialLimit: 250000,
  },
  ROLE_AUD_INT: {
    approvalLevel: 3,
    canApprove: false,
    canReject: true,
    canRequestRevision: true,
    canDelegate: false,
    canEscalate: true,
    departmentScope: "ALL",
    financialLimit: 0,
  },
  ROLE_PRC_OFF: {
    approvalLevel: 1,
    canApprove: false,
    canReject: false,
    canRequestRevision: true,
    canDelegate: false,
    canEscalate: true,
    departmentScope: "PROCUREMENT",
    financialLimit: 50000,
  },
  ROLE_EQP_WRK: {
    approvalLevel: 1,
    canApprove: false,
    canReject: false,
    canRequestRevision: false,
    canDelegate: false,
    canEscalate: true,
    departmentScope: "EQUIPMENT",
    financialLimit: 50000,
  },
  ROLE_SCM_STR: {
    approvalLevel: 1,
    canApprove: false,
    canReject: false,
    canRequestRevision: false,
    canDelegate: false,
    canEscalate: true,
    departmentScope: "WAREHOUSE",
    financialLimit: 0,
  },
  ROLE_FLT_DSP: {
    approvalLevel: 1,
    canApprove: false,
    canReject: false,
    canRequestRevision: false,
    canDelegate: false,
    canEscalate: true,
    departmentScope: "FLEET",
    financialLimit: 0,
  },
};

export async function seedWorkflowsAndRolePrivileges() {
  console.log("Starting Enterprise Roles & Workflows Privilege Sync...");

  // 1. Update Role privileges
  for (const [code, privs] of Object.entries(ROLE_PRIVILEGE_UPDATES)) {
    const role = await prisma.role.findFirst({
      where: {
        OR: [{ code }, { name: { equals: code.replace("ROLE_", "").replace(/_/g, " "), mode: "insensitive" } }],
      },
    });

    if (role) {
      await prisma.role.update({
        where: { id: role.id },
        data: {
          code,
          approvalLevel: privs.approvalLevel,
          canApprove: privs.canApprove,
          canReject: privs.canReject,
          canRequestRevision: privs.canRequestRevision,
          canDelegate: privs.canDelegate,
          canEscalate: privs.canEscalate,
          departmentScope: privs.departmentScope,
          financialLimit: privs.financialLimit,
        },
      });
      console.log(`✓ Updated approval privileges for ${role.name} (${code})`);
    }
  }

  // 2. Upsert Canonical Workflows safely (preserve admin customizations if versions exist)
  for (const wf of CANONICAL_WORKFLOWS) {
    const existing = await prisma.approvalWorkflowDefinition.findUnique({
      where: { code: wf.code },
      include: { steps: { orderBy: { stepNumber: "asc" } }, versions: true },
    });

    let workflowId = existing?.id;
    if (!existing) {
      const created = await prisma.approvalWorkflowDefinition.create({
        data: {
          code: wf.code,
          module: wf.module,
          title: wf.title,
          description: wf.description,
          entityType: wf.entityType,
          slaHours: wf.slaHours,
          currentVersion: 1,
          isActive: true,
        },
      });
      workflowId = created.id;

      for (const step of wf.steps) {
        await prisma.approvalWorkflowStep.create({
          data: {
            workflowId,
            stepNumber: step.stepNumber,
            stageOrder: step.stageOrder ?? step.stepNumber,
            executionMode: step.executionMode ?? "SEQUENTIAL",
            parallelQuorum: step.parallelQuorum ?? "ALL",
            stepName: step.stepName,
            assigneeType: step.assigneeType ?? "ROLE",
            requiredRoleCode: step.requiredRoleCode,
            responsibleDepartment: step.responsibleDepartment || null,
            approvalLevel: step.approvalLevel,
            minAmount: step.minAmount ?? 0,
            maxAmount: step.maxAmount,
            conditionType:
              step.conditionType ||
              (step.maxAmount !== undefined && step.maxAmount !== null ? "AMOUNT_RANGE" : "ALWAYS"),
            isOptional: step.isOptional ?? false,
            allowRevision: step.allowRevision,
            allowDelegation: step.allowDelegation,
            isMandatory: step.isMandatory,
            slaHours: step.slaHours ?? 24,
          },
        });
      }
      console.log(`✓ Created workflow: ${wf.title} (${wf.steps.length} steps)`);
    } else if (existing.versions.length === 0) {
      // First-time upgrade of pre-existing seeded steps: ensure sequential stageOrder = stepNumber
      for (const existingStep of existing.steps) {
        await prisma.approvalWorkflowStep.update({
          where: { id: existingStep.id },
          data: {
            stageOrder: existingStep.stepNumber,
            executionMode: existingStep.executionMode || "SEQUENTIAL",
            conditionType: existingStep.conditionType || "ALWAYS",
          },
        });
      }
      console.log(`✓ Upgraded stage ordering on existing workflow: ${wf.code}`);
    }

    // Ensure v1 version snapshot exists for version control
    const wfWithSteps = await prisma.approvalWorkflowDefinition.findUnique({
      where: { id: workflowId! },
      include: { steps: { orderBy: [{ stageOrder: "asc" }, { stepNumber: "asc" }] }, versions: true },
    });

    if (wfWithSteps && wfWithSteps.versions.length === 0) {
      await prisma.approvalWorkflowVersion.create({
        data: {
          workflowId: wfWithSteps.id,
          versionNumber: wfWithSteps.currentVersion || 1,
          changeSummary: "Initial baseline workflow configuration snapshot",
          createdByName: "System Initialization",
          snapshotJson: {
            code: wfWithSteps.code,
            module: wfWithSteps.module,
            title: wfWithSteps.title,
            description: wfWithSteps.description,
            entityType: wfWithSteps.entityType,
            slaHours: wfWithSteps.slaHours,
            steps: wfWithSteps.steps,
          } as any,
        },
      });
    }
  }

  // 3. Seed an initial active delegation of authority (e.g. Commercial Director delegating to Contracts Manager for minor items)
  const commDir = await prisma.role.findFirst({ where: { code: "ROLE_COMM_DIR" } });
  const conMgr = await prisma.role.findFirst({ where: { code: "ROLE_CON_MGR" } });
  const paymentWf = await prisma.approvalWorkflowDefinition.findUnique({ where: { code: "WF_PAYMENT_CERT" } });

  if (commDir && conMgr && paymentWf) {
    const existingDelegation = await prisma.approvalDelegation.findFirst({
      where: { delegatorRole: "ROLE_COMM_DIR", assigneeRole: "ROLE_CON_MGR" },
    });

    if (!existingDelegation) {
      await prisma.approvalDelegation.create({
        data: {
          workflowId: paymentWf.id,
          delegatorId: "system-admin-id",
          delegatorRole: "ROLE_COMM_DIR",
          assigneeId: "contracts-mgr-id",
          assigneeRole: "ROLE_CON_MGR",
          reason: "Standing delegation for routine subcontractor IPC valuation review up to 5,000,000 ETB",
          startDate: new Date(),
          endDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), // 90 days
          maxAmount: 5000000,
          status: "ACTIVE",
        },
      });
      console.log("✓ Seeded active Delegation of Authority (DoA) rule");
    }
  }

  console.log("🎉 Successfully synchronized all Enterprise Roles & Approval Workflows!");
}

if (require.main === module) {
  seedWorkflowsAndRolePrivileges()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("Seed error:", err);
      process.exit(1);
    });
}

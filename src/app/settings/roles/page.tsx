import { prisma } from "@/lib/prisma";
import RBACClientView from "./RBACClientView";

export const dynamic = "force-dynamic";

export default async function RBACPage() {
  const [roles, permissions, users, auditLogs, workflows, delegations] = await Promise.all([
    prisma.role.findMany({
      include: {
        permissions: {
          select: { id: true, name: true, module: true, action: true },
        },
        users: {
          select: {
            id: true,
            username: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        _count: { select: { users: true, permissions: true } },
      },
      orderBy: [{ category: "asc" }, { name: "asc" }],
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
        _count: { select: { roles: true } },
      },
      orderBy: [{ module: "asc" }, { name: "asc" }],
    }),
    prisma.user.findMany({
      include: {
        role: {
          select: {
            id: true,
            name: true,
            code: true,
            category: true,
            financialLimit: true,
            approvalLevel: true,
            canApprove: true,
          },
        },
      },
      orderBy: { username: "asc" },
    }),
    prisma.auditLog.findMany({
      where: {
        entity: { in: ["Role", "Permission", "User", "SystemSecurity", "ApprovalWorkflowStep", "ApprovalDelegation"] },
      },
      orderBy: { timestamp: "desc" },
      take: 60,
      include: {
        user: {
          select: {
            username: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    }),
    prisma.approvalWorkflowDefinition.findMany({
      include: {
        steps: {
          orderBy: { stepNumber: "asc" },
        },
        delegations: {
          where: { status: "ACTIVE" },
        },
      },
      orderBy: { code: "asc" },
    }),
    prisma.approvalDelegation.findMany({
      include: {
        workflow: {
          select: { id: true, code: true, title: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
  ]);

  return (
    <RBACClientView
      initialRoles={roles as any}
      initialPermissions={permissions}
      initialUsers={users as any}
      initialAuditLogs={auditLogs}
      initialWorkflows={workflows as any}
      initialDelegations={delegations as any}
    />
  );
}

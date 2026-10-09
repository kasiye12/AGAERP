import { prisma } from "@/lib/prisma";
import RBACClientView from "./RBACClientView";

export const dynamic = "force-dynamic";

export default async function RBACPage() {
  const [roles, permissions, users, auditLogs] = await Promise.all([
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
          },
        },
      },
      orderBy: { username: "asc" },
    }),
    prisma.auditLog.findMany({
      where: {
        entity: { in: ["Role", "Permission", "User", "SystemSecurity"] },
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
  ]);

  return (
    <RBACClientView
      initialRoles={roles as any}
      initialPermissions={permissions}
      initialUsers={users as any}
      initialAuditLogs={auditLogs}
    />
  );
}

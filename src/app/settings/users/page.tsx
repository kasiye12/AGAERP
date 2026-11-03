import { prisma } from "@/lib/prisma";
import { UserManagementClientView } from "./UserManagementClientView";

export const dynamic = "force-dynamic";

export default async function UsersSettingsPage() {
  const [users, roles, auditLogs, allProjects] = await Promise.all([
    prisma.user.findMany({
      include: {
        role: {
          include: {
            permissions: true,
          },
        },
        projectsManaged: {
          select: {
            id: true,
            code: true,
            name: true,
            status: true,
          },
        },
        projectAssignments: {
          include: {
            project: {
              select: {
                id: true,
                code: true,
                name: true,
                status: true,
                location: true,
              },
            },
          },
          orderBy: [{ isPrimary: "desc" }, { assignedAt: "asc" }],
        },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.role.findMany({
      include: {
        permissions: true,
      },
      orderBy: { name: "asc" },
    }),
    prisma.auditLog.findMany({
      where: {
        entity: "User",
      },
      take: 40,
      orderBy: { timestamp: "desc" },
      include: {
        user: true,
      },
    }),
    prisma.project.findMany({
      select: {
        id: true,
        code: true,
        name: true,
        status: true,
        managerId: true,
      },
      orderBy: { code: "asc" },
    }),
  ]);

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto">
      <UserManagementClientView
        users={users}
        roles={roles}
        auditLogs={auditLogs}
        allProjects={allProjects}
      />
    </div>
  );
}

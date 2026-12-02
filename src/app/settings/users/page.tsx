import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { canUserAccessRoute } from "@/lib/rbac";
import { UserManagementClientView } from "./UserManagementClientView";

export const dynamic = "force-dynamic";

function safeParseJson(val: unknown) {
  if (typeof val !== "string") return val;
  try {
    return JSON.parse(val);
  } catch {
    return val;
  }
}

export default async function UsersSettingsPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const accessCheck = canUserAccessRoute(session.user as any, "/settings/users");
  if (!accessCheck.allowed) {
    redirect("/unauthorized?from=/settings/users&module=SYSTEM");
  }

  const [usersRaw, roles, auditLogsRaw, allProjects, employees] = await Promise.all([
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
        user: {
          select: {
            id: true,
            username: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    }),
    prisma.project.findMany({
      select: {
        id: true,
        code: true,
        name: true,
        status: true,
        managerId: true,
        location: true,
        manager: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            username: true,
            jobTitle: true,
          },
        },
        userAssignments: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                firstName: true,
                lastName: true,
                jobTitle: true,
                department: true,
              },
            },
          },
          orderBy: [{ isPrimary: "desc" }, { assignedAt: "asc" }],
        },
      },
      orderBy: { code: "asc" },
    }),
    prisma.employee.findMany({
      where: { status: "ACTIVE" },
      select: {
        id: true,
        employeeCode: true,
        firstName: true,
        lastName: true,
        department: true,
        position: true,
        status: true,
        gender: true,
      },
      orderBy: { firstName: "asc" },
    }),
  ]);

  // Sanitize sensitive password hashes before crossing RSC boundary
  const users = usersRaw.map(({ passwordHash: _passwordHash, ...safeUser }) => safeUser);
  const auditLogs = auditLogsRaw.map((log) => ({
    ...log,
    changes: safeParseJson(log.changes),
  }));

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto">
      <UserManagementClientView
        users={users}
        roles={roles}
        auditLogs={auditLogs}
        allProjects={allProjects}
        employees={employees}
      />
    </div>
  );
}

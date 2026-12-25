import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { canUserAccessRoute } from "@/lib/rbac";
import Link from "next/link";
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

  const [usersRaw, roles, auditLogsRaw, allProjects, employees, dataScopeCount, roleProfileCount, docTypeRuleCount] = await Promise.all([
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
    prisma.userDataScope.count(),
    prisma.roleProfile.count(),
    prisma.docTypePermissionRule.count(),
  ]);

  // Sanitize sensitive password hashes before crossing RSC boundary
  const users = usersRaw.map(({ passwordHash: _passwordHash, ...safeUser }) => safeUser);
  const auditLogs = auditLogsRaw.map((log) => ({
    ...log,
    changes: safeParseJson(log.changes),
  }));

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto space-y-5">
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 border border-slate-800 p-4 text-white flex flex-wrap items-center justify-between gap-4 shadow-md text-xs">
        <div>
          <div className="font-bold text-emerald-300 uppercase tracking-wider text-[10px]">
            ERPNext-Style Governance Connected
          </div>
          <div className="font-semibold mt-0.5 text-slate-200">
            <strong>{docTypeRuleCount}</strong> DocType Perm Rules &bull;{" "}
            <strong>{roleProfileCount}</strong> Role Profiles &bull;{" "}
            <strong>{dataScopeCount}</strong> User Data Scopes
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/settings/roles"
            className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold"
          >
            Open Role Permission Studio →
          </Link>
          <Link
            href="/settings/workflows"
            className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold"
          >
            Open Workflow Builder →
          </Link>
        </div>
      </div>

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

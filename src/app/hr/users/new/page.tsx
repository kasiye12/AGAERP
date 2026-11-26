import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { NewUserClientForm } from "./NewUserClientForm";

export const dynamic = "force-dynamic";

export default async function NewUserPage() {
  const [roles, employees, existingUsers] = await Promise.all([
    prisma.role.findMany({
      orderBy: { name: "asc" },
    }),
    prisma.employee.findMany({
      where: { status: "ACTIVE" },
      orderBy: { firstName: "asc" },
    }),
    prisma.user.findMany({
      select: {
        id: true,
        username: true,
        staffId: true,
        firstName: true,
        lastName: true,
      },
    }),
  ]);

  return (
    <div className="max-w-4xl mx-auto pb-12 p-4 sm:p-6">
      <div className="mb-6">
        <Link
          href="/settings/users"
          className="inline-flex items-center text-sm font-semibold text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 mb-2"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to System Users Directory
        </Link>
        <h1 className="text-2xl font-black text-gray-900 dark:text-white">
          Provision System User &amp; HR Employee Sync
        </h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Link user credentials to an existing HR Employee record or register a new employee with synchronized accounts.
        </p>
      </div>

      <NewUserClientForm
        roles={roles}
        employees={employees}
        existingUsers={existingUsers}
      />
    </div>
  );
}

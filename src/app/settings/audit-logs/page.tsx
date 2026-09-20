import { prisma } from "@/lib/prisma";
import { AuditLogsClientView } from "./AuditLogsClientView";

export const dynamic = "force-dynamic";

export default async function AuditLogsPage() {
  const [logs, distinctEntityRecords] = await Promise.all([
    prisma.auditLog.findMany({
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            role: true,
          },
        },
      },
      orderBy: { timestamp: "desc" },
      take: 250, // Display up to 250 recent records
    }),
    prisma.auditLog.findMany({
      select: { entity: true },
      distinct: ["entity"],
      orderBy: { entity: "asc" },
    }),
  ]);

  const allEntities = distinctEntityRecords.map((r) => r.entity);

  return (
    <div className="pb-16">
      <AuditLogsClientView initialLogs={logs} allEntities={allEntities} />
    </div>
  );
}

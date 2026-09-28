import { prisma } from "@/lib/prisma";
import { SettingsClientView } from "./SettingsClientView";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const [
    auditLogs,
    projectCount,
    activeProjectCount,
    employeeCount,
    poCount,
    docCount,
    subcontractorCount,
    certCount,
    totalAuditCount,
    userCount,
    roleCount,
  ] = await Promise.all([
    prisma.auditLog.findMany({
      take: 50,
      orderBy: {
        timestamp: "desc",
      },
      include: {
        user: true,
      },
    }),
    prisma.project.count(),
    prisma.project.count({ where: { status: "ACTIVE" } }),
    prisma.employee.count(),
    prisma.purchaseOrder.count(),
    prisma.documentRecord.count(),
    prisma.subContractor.count(),
    prisma.paymentCertificate.count(),
    prisma.auditLog.count(),
    prisma.user.count(),
    prisma.role.count(),
  ]);

  const serializedLogs = auditLogs.map((l) => ({
    id: l.id,
    action: l.action,
    entity: l.entity,
    entityId: l.entityId || null,
    userId: l.userId || null,
    userName:
      l.user?.username ||
      (l.userId ? `User #${l.userId.slice(0, 6)}` : "System Daemon"),
    timestamp: l.timestamp.toISOString(),
    changes: l.changes,
  }));

  const metrics = {
    projectCount,
    activeProjectCount,
    employeeCount,
    poCount,
    docCount,
    subcontractorCount,
    certCount,
    totalAuditCount,
    userCount,
    roleCount,
  };

  return <SettingsClientView auditLogs={serializedLogs} metrics={metrics} />;
}

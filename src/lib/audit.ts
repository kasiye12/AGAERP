import { prisma } from "./prisma"

export async function logAudit(
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'APPROVE' | 'REJECT',
  entity: string,
  entityId: string,
  userId: string,
  changes?: Record<string, any>
) {
  try {
    await prisma.auditLog.create({
      data: {
        action,
        entity,
        entityId,
        userId,
        changes: changes ? changes : undefined,
      }
    })
  } catch (error) {
    console.error("Failed to write audit log:", error)
  }
}

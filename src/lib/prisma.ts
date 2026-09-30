import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

// If schema was updated and new models like clearanceRecord, timeSheet, safetyIncident, annualLeaveRoster, or paymentVoucher are missing from cached client, refresh it
if (globalForPrisma.prisma && (!(globalForPrisma.prisma as any).timeSheet || !(globalForPrisma.prisma as any).clearanceRecord || !(globalForPrisma.prisma as any).safetyIncident || !(globalForPrisma.prisma as any).annualLeaveRoster || !(globalForPrisma.prisma as any).paymentVoucher)) {
  globalForPrisma.prisma = undefined
}

export const prisma = globalForPrisma.prisma ?? new PrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma

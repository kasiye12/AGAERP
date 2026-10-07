import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

// If schema was updated and new models like equipmentRentalAgreement, equipmentPaymentCertificate, etc. are missing from cached client, refresh it
if (
  globalForPrisma.prisma &&
  (!(globalForPrisma.prisma as any).equipmentRentalAgreement ||
    !(globalForPrisma.prisma as any).equipmentPaymentCertificate ||
    !(globalForPrisma.prisma as any).timeSheet ||
    !(globalForPrisma.prisma as any).taxConfig ||
    !(globalForPrisma.prisma as any).purchaseRequisition ||
    !(globalForPrisma.prisma as any).quotation ||
    !(globalForPrisma.prisma as any).paymentVoucher ||
    !(globalForPrisma.prisma as any).personnelAction ||
    !(globalForPrisma.prisma as any).passportRecord ||
    !(globalForPrisma.prisma as any).siteDailyDiary ||
    !(globalForPrisma.prisma as any).siteImprestFloat ||
    !(globalForPrisma.prisma as any).pettyCashVoucher ||
    !(globalForPrisma.prisma as any).subcontractorRetentionAccount ||
    !(globalForPrisma.prisma as any).fuelBowser ||
    !(globalForPrisma.prisma as any).toolboxTalkRecord ||
    !(globalForPrisma.prisma as any).subcontractorAdvanceAccount ||
    !(globalForPrisma.prisma as any).subcontractorContraCharge ||
    !(globalForPrisma.prisma as any).subcontractorDelayPenalty ||
    !(globalForPrisma.prisma as any).subcontractorVariationOrder ||
    !(globalForPrisma.prisma as any).subcontractorFinalAccount ||
    !(globalForPrisma.prisma as any).clientInvoice ||
    !(globalForPrisma.prisma as any).cashReceiptVoucher ||
    !(globalForPrisma.prisma as any).bankAccount ||
    !(globalForPrisma.prisma as any).bankReconciliation ||
    !(globalForPrisma.prisma as any).contractClaim ||
    !(globalForPrisma.prisma as any).qualityInspection ||
    !(globalForPrisma.prisma as any).siteMeasurementSheet)
) {
  globalForPrisma.prisma = undefined
}

export const prisma = globalForPrisma.prisma ?? new PrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma

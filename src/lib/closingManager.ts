import { prisma } from "./prisma";
import {
  ETHIOPIAN_MONTHS,
  gregorianToEthiopian,
  ethiopianToGregorian,
  getDaysInEthiopianMonth,
} from "./ethiopianCalendar";
import { isUserUniversalAdmin } from "./projectAccess";

export interface FiscalPeriodSummary {
  id: string;
  fiscalYear: string;
  periodNumber: number;
  periodNameEn: string;
  periodNameAm: string;
  startDate: string;
  endDate: string;
  status: "OPEN" | "SOFT_CLOSED" | "HARD_LOCKED";
  isPagume: boolean;
  closedAt: string | null;
  closedBy: string | null;
  reopenedAt: string | null;
  reopenedBy: string | null;
  reopenReason: string | null;
  notes: string | null;
}

export interface StoreClosingSummary {
  id: string;
  name: string;
  location: string | null;
  isFrozenForCount: boolean;
  frozenAt: string | null;
  frozenBy: string | null;
  freezeReason: string | null;
  lastClose?: {
    id: string;
    fiscalYear: string;
    periodName: string;
    status: string;
    bookValueEtb: number;
    countedValueEtb: number;
    discrepancyEtb: number;
    overageItemsCount: number;
    shortageItemsCount: number;
    committeeChair: string | null;
    internalAuditor: string | null;
    siteEngineer: string | null;
    notes: string | null;
  } | null;
}

/**
 * Validates whether a user has administrative authorization to open, close, or lock
 * fiscal periods and freeze/reconcile inventory stores.
 */
export async function isClosingAdmin(userId?: string | null): Promise<boolean> {
  if (!userId) return false;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      role: {
        include: {
          permissions: true,
        },
      },
    },
  });

  if (!user || !user.isActive) return false;

  // 1. Universal administrator check
  if (isUserUniversalAdmin(user)) return true;

  // 2. Role code check
  if (user.role.code === "ROLE_SYS_ADMIN" || user.role.code === "ROLE_FIN_DIR") return true;

  // 3. Role name check
  const roleNameLower = user.role.name.toLowerCase();
  if (
    roleNameLower.includes("admin") ||
    roleNameLower.includes("cfo") ||
    roleNameLower.includes("finance director") ||
    roleNameLower.includes("general manager") ||
    roleNameLower.includes("managing director")
  ) {
    return true;
  }

  // 4. Permission check
  const permNames = new Set(user.role.permissions.map((p) => p.name));
  return permNames.has("FIN_MANAGE_FISCAL_PERIODS") || permNames.has("SYS_ADMIN");
}

/**
 * Returns the default current Ethiopian fiscal year string (e.g. "2017 E.C. (2024/25 G.C.)")
 */
export function getCurrentEthiopianFiscalYear(): string {
  const ethNow = gregorianToEthiopian(new Date());
  return `${ethNow.year} E.C.`;
}

/**
 * Initializes or retrieves the 13 Ethiopian fiscal periods (Meskerem to Pagume)
 * for a specific Ethiopian fiscal year.
 */
export async function getOrCreateFiscalPeriods(fiscalYearInput?: string): Promise<FiscalPeriodSummary[]> {
  const currentEth = gregorianToEthiopian(new Date());
  const yearNum = currentEth.year;
  const fiscalYear = fiscalYearInput?.trim() || `${yearNum} E.C.`;

  // Extract year number from string if provided
  const match = fiscalYear.match(/\d{4}/);
  const targetYear = match ? parseInt(match[0], 10) : yearNum;

  // Check if periods already exist in database
  let periods = await prisma.fiscalPeriod.findMany({
    where: { fiscalYear },
    orderBy: { periodNumber: "asc" },
    include: {
      closedBy: { select: { firstName: true, lastName: true, username: true } },
      reopenedBy: { select: { firstName: true, lastName: true, username: true } },
    },
  });

  // If not seeded, initialize all 13 periods
  if (periods.length === 0) {
    const periodData = ETHIOPIAN_MONTHS.map((m) => {
      const daysInMonth = getDaysInEthiopianMonth(targetYear, m.id);
      const startGc = ethiopianToGregorian({ year: targetYear, month: m.id, day: 1 });
      const endGc = ethiopianToGregorian({ year: targetYear, month: m.id, day: daysInMonth });

      return {
        fiscalYear,
        periodNumber: m.id,
        periodNameEn: m.nameEn,
        periodNameAm: m.nameAm,
        startDate: startGc,
        endDate: endGc,
        status: "OPEN" as const,
        isPagume: m.id === 13,
      };
    });

    for (const p of periodData) {
      await prisma.fiscalPeriod.upsert({
        where: {
          fiscalYear_periodNumber: {
            fiscalYear: p.fiscalYear,
            periodNumber: p.periodNumber,
          },
        },
        create: p,
        update: {},
      });
    }

    periods = await prisma.fiscalPeriod.findMany({
      where: { fiscalYear },
      orderBy: { periodNumber: "asc" },
      include: {
        closedBy: { select: { firstName: true, lastName: true, username: true } },
        reopenedBy: { select: { firstName: true, lastName: true, username: true } },
      },
    });
  }

  return periods.map((p) => ({
    id: p.id,
    fiscalYear: p.fiscalYear,
    periodNumber: p.periodNumber,
    periodNameEn: p.periodNameEn,
    periodNameAm: p.periodNameAm,
    startDate: p.startDate.toISOString(),
    endDate: p.endDate.toISOString(),
    status: p.status as "OPEN" | "SOFT_CLOSED" | "HARD_LOCKED",
    isPagume: p.isPagume,
    closedAt: p.closedAt ? p.closedAt.toISOString() : null,
    closedBy: p.closedBy ? `${p.closedBy.firstName} ${p.closedBy.lastName} (@${p.closedBy.username})` : null,
    reopenedAt: p.reopenedAt ? p.reopenedAt.toISOString() : null,
    reopenedBy: p.reopenedBy ? `${p.reopenedBy.firstName} ${p.reopenedBy.lastName} (@${p.reopenedBy.username})` : null,
    reopenReason: p.reopenReason,
    notes: p.notes,
  }));
}

/**
 * Checks whether an operational transaction date falls within a locked or closed fiscal period.
 */
export async function validateTransactionDatePeriod(
  date: Date,
  userId?: string | null
): Promise<{ allowed: boolean; message?: string; period?: any }> {
  // Check if date falls in a HARD_LOCKED or SOFT_CLOSED period
  const period = await prisma.fiscalPeriod.findFirst({
    where: {
      startDate: { lte: date },
      endDate: { gte: date },
    },
  });

  if (!period) {
    // If no explicit period record exists, allow transaction
    return { allowed: true };
  }

  if (period.status === "HARD_LOCKED") {
    const isAdmin = await isClosingAdmin(userId);
    if (!isAdmin) {
      return {
        allowed: false,
        message: `Operation Blocked: Ethiopian Fiscal Period [${period.periodNameAm} / ${period.periodNameEn} ${period.fiscalYear}] is HARD-LOCKED by Administration. Posting to locked periods is restricted.`,
        period,
      };
    }
  }

  if (period.status === "SOFT_CLOSED") {
    const isAdmin = await isClosingAdmin(userId);
    if (!isAdmin) {
      return {
        allowed: false,
        message: `Operation Blocked: Ethiopian Fiscal Period [${period.periodNameAm} / ${period.periodNameEn} ${period.fiscalYear}] is SOFT-CLOSED by Administration. Only adjusting journal entries by Finance Administration are permitted.`,
        period,
      };
    }
  }

  return { allowed: true, period };
}

/**
 * Checks whether an inventory store is currently frozen for physical stock counting.
 */
export async function validateStoreNotFrozen(
  storeId?: string | null,
  userId?: string | null
): Promise<{ allowed: boolean; message?: string }> {
  if (!storeId) return { allowed: true };

  const store = await prisma.store.findUnique({
    where: { id: storeId },
    select: { id: true, name: true, isFrozenForCount: true, freezeReason: true },
  });

  if (!store) return { allowed: true };

  if (store.isFrozenForCount) {
    const isAdmin = await isClosingAdmin(userId);
    if (!isAdmin) {
      return {
        allowed: false,
        message: `Store Movement Blocked: Warehouse "${store.name}" is currently FROZEN for Physical Inventory Count (የዕቃ ቆጠራ ዝግት) by Administration. Vouchers (SIV, SRV, STV, GRN) cannot be processed until the physical count is reconciled.`,
      };
    }
  }

  return { allowed: true };
}

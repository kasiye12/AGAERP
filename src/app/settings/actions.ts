"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function runSystemDiagnostic(): Promise<{
  success: boolean;
  latencyMs: number;
  message: string;
}> {
  const startTime = Date.now();

  try {
    // Perform query to test DB latency
    await prisma.$queryRaw`SELECT 1`;
    const latencyMs = Date.now() - startTime;

    // Log diagnostic audit entry
    await prisma.auditLog.create({
      data: {
        action: "SYSTEM_DIAGNOSTIC",
        entity: "Database",
        changes: {
          latencyMs,
          status: "HEALTHY",
          checkedAt: new Date().toISOString(),
        },
      },
    });

    revalidatePath("/settings");

    return {
      success: true,
      latencyMs,
      message: `Database ping successful (${latencyMs}ms). Health: 100% OK.`,
    };
  } catch (error: any) {
    return {
      success: false,
      latencyMs: Date.now() - startTime,
      message: error?.message || "Diagnostic check encountered an error.",
    };
  }
}

export async function updateCompanySettings(data: {
  companyNameEn?: string;
  companyNameAm?: string;
  grade?: string;
  tinNumber?: string;
  vatNumber?: string;
  phone?: string;
  fax?: string;
  poBox?: string;
  email?: string;
  address?: string;
  mottoEn?: string;
  mottoAm?: string;
  vatRate?: number;
  whtRate?: number;
  whtNonTinRate?: number;
  pensionEmpRate?: number;
  pensionOrgRate?: number;
  retentionRate?: number;
  defaultSignatoryName?: string;
  defaultSignatoryTitle?: string;
  hrSignatoryName?: string;
  hrSignatoryTitle?: string;
  showIsoBadges?: boolean;
  showAmharicHeader?: boolean;
  showFooterSwoosh?: boolean;
  showWatermark?: boolean;
  watermarkText?: string;
  headerAccentColor?: string;
  refPrefix?: string;
  letterheadStyle?: string;
  logoUrl?: string | null;
  headerImageUrl?: string | null;
  footerImageUrl?: string | null;
  fullLetterheadUrl?: string | null;
}) {
  try {
    const updated = await prisma.companySetting.upsert({
      where: { id: "default" },
      update: {
        ...data,
      },
      create: {
        id: "default",
        ...data,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_COMPANY_SETTINGS",
        entity: "CompanySetting",
        entityId: "default",
        changes: data,
      },
    });

    revalidatePath("/settings");
    revalidatePath("/hr/letters");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to update company settings:", error);
    return {
      success: false,
      error: error?.message || "Failed to update company settings.",
    };
  }
}

export async function resetCompanyLogo() {
  try {
    const updated = await prisma.companySetting.upsert({
      where: { id: "default" },
      update: {
        logoUrl: "/images/company/tnt-logo.png",
      },
      create: {
        id: "default",
        logoUrl: "/images/company/tnt-logo.png",
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "RESET_COMPANY_LOGO",
        entity: "CompanySetting",
        entityId: "default",
        changes: { logoUrl: "/images/company/tnt-logo.png" },
      },
    });

    revalidatePath("/settings");
    return { success: true, logoUrl: updated.logoUrl };
  } catch (error: any) {
    console.error("Failed to reset company logo:", error);
    return {
      success: false,
      error: error?.message || "Failed to reset company logo.",
    };
  }
}


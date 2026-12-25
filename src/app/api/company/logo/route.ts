import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { DEFAULT_COMPANY_SETTINGS, invalidateCompanySettingsCache } from "@/lib/companySettings";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const setting = await prisma.companySetting.findFirst({
      select: {
        logoUrl: true,
        companyNameEn: true,
        companyNameAm: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({
      success: true,
      logoUrl: setting?.logoUrl || DEFAULT_COMPANY_SETTINGS.logoUrl,
      companyNameEn: setting?.companyNameEn || DEFAULT_COMPANY_SETTINGS.companyNameEn,
      companyNameAm: setting?.companyNameAm || DEFAULT_COMPANY_SETTINGS.companyNameAm,
      updatedAt: setting?.updatedAt || new Date().toISOString(),
    });
  } catch (error: any) {
    return NextResponse.json({
      success: true,
      logoUrl: DEFAULT_COMPANY_SETTINGS.logoUrl,
      companyNameEn: DEFAULT_COMPANY_SETTINGS.companyNameEn,
      companyNameAm: DEFAULT_COMPANY_SETTINGS.companyNameAm,
    });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const userEmail = session?.user?.email || "admin@enterprise.et";

    const body = await req.json().catch(() => ({}));
    const { logoUrl, reset } = body;

    const targetUrl = reset ? "/images/company/aga-logo.png" : (logoUrl || "/images/company/aga-logo.png");

    const updated = await prisma.companySetting.upsert({
      where: { id: "default" },
      update: { logoUrl: targetUrl },
      create: {
        id: "default",
        logoUrl: targetUrl,
      },
    });
    invalidateCompanySettingsCache();

    await prisma.auditLog.create({
      data: {
        action: reset ? "RESET_COMPANY_LOGO" : "UPDATE_COMPANY_LOGO",
        entity: "CompanySetting",
        entityId: "default",
        changes: {
          logoUrl: targetUrl,
          reset: !!reset,
          updatedBy: userEmail,
        },
      },
    });

    return NextResponse.json({
      success: true,
      message: reset ? "Company logo reset to default." : "Company logo updated successfully.",
      logoUrl: updated.logoUrl,
    });
  } catch (error: any) {
    console.error("Error setting company logo:", error);
    return NextResponse.json(
      { success: false, message: error?.message || "Failed to update logo" },
      { status: 500 }
    );
  }
}

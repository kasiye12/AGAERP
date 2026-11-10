import { NextResponse } from "next/server";
import { getCompanySettings } from "@/lib/companySettings";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const settings = await getCompanySettings();
    return NextResponse.json(
      {
        success: true,
        settings,
      },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (error: any) {
    console.error("Error in /api/company/settings GET:", error);
    return NextResponse.json(
      {
        success: false,
        error: error?.message || "Failed to retrieve company settings",
      },
      { status: 500 }
    );
  }
}

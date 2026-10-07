import { NextRequest, NextResponse } from "next/server";
import { verifyDocumentReference } from "@/app/verify/actions";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const ref = searchParams.get("ref") || searchParams.get("id") || "";

  if (!ref.trim()) {
    return NextResponse.json(
      { success: false, error: "Missing document reference parameter 'ref'." },
      { status: 400 }
    );
  }

  const result = await verifyDocumentReference(ref);
  if (result.found) {
    return NextResponse.json({
      success: true,
      verified: true,
      document: result,
    });
  }

  return NextResponse.json(
    {
      success: true,
      verified: false,
      message: `No official record matching '${ref}'.`,
    },
    { status: 404 }
  );
}

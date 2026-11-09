import { NextRequest, NextResponse } from "next/server";
import { readFile, stat } from "fs/promises";
import path from "path";

export const dynamic = "force-dynamic";

const MIME_TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  svg: "image/svg+xml",
  gif: "image/gif",
  ico: "image/x-icon",
  bmp: "image/bmp",
  avif: "image/avif",
  pdf: "application/pdf",
};

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path: segments } = await params;

    if (!segments || segments.length === 0) {
      return NextResponse.json({ error: "File not specified" }, { status: 400 });
    }

    // Guard against directory traversal
    for (const segment of segments) {
      if (segment.includes("..") || segment.includes("/") || segment.includes("\\")) {
        return NextResponse.json({ error: "Invalid path" }, { status: 400 });
      }
    }

    const relativeSubpath = path.join(...segments);
    const ext = relativeSubpath.split(".").pop()?.toLowerCase() || "";
    const contentType = MIME_TYPES[ext] || "application/octet-stream";

    // Determine project root directory
    let projectRoot = process.cwd();
    if (projectRoot.includes(".next/standalone")) {
      projectRoot = projectRoot.split(".next/standalone")[0];
      if (projectRoot.endsWith("/")) projectRoot = projectRoot.slice(0, -1);
    }

    const candidatePaths = [
      path.join(/* turbopackIgnore: true */ projectRoot, "public", "images", relativeSubpath),
      path.join(/* turbopackIgnore: true */ projectRoot, ".next", "standalone", "public", "images", relativeSubpath),
      path.join(/* turbopackIgnore: true */ process.cwd(), "public", "images", relativeSubpath),
      path.join(/* turbopackIgnore: true */ process.cwd(), relativeSubpath),
    ];

    let foundPath: string | null = null;
    for (const p of candidatePaths) {
      try {
        const s = await stat(/* turbopackIgnore: true */ p);
        if (s.isFile()) {
          foundPath = p;
          break;
        }
      } catch {
        // File doesn't exist at this candidate path
      }
    }

    if (!foundPath) {
      return NextResponse.json({ error: "Image not found" }, { status: 404 });
    }

    const fileBuffer = await readFile(/* turbopackIgnore: true */ foundPath);

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
      },
    });
  } catch (error: any) {
    console.error("Error serving image dynamically:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

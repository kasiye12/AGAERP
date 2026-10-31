import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const userEmail = session?.user?.email || "admin@enterprise.et";

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const target = ((formData.get("target") as string) || "header").toLowerCase(); // "header" | "footer" | "full"

    if (!file) {
      return NextResponse.json({ success: false, message: "No file provided" }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const uploadDir = path.join(process.cwd(), "public", "images", "company");
    await mkdir(uploadDir, { recursive: true });

    const timestamp = Date.now();
    const ext = file.name.split(".").pop()?.toLowerCase() || "png";
    const filename = `aga-${target}-${timestamp}.${ext}`;
    const filePath = path.join(uploadDir, filename);

    await writeFile(filePath, buffer);

    // Also mirror to standalone directory if present
    const standaloneDir = path.join(process.cwd(), ".next", "standalone", "public", "images", "company");
    try {
      await mkdir(standaloneDir, { recursive: true });
      await writeFile(path.join(standaloneDir, filename), buffer);
      if (target === "logo") {
        await writeFile(path.join(uploadDir, "aga-logo.png"), buffer);
        await writeFile(path.join(standaloneDir, "aga-logo.png"), buffer);
      }
    } catch {
      // Standalone folder mirror fallback
    }

    const publicUrl = `/images/company/${filename}`;

    const updateData: Record<string, string> = {};

    if (target === "logo") {
      updateData.logoUrl = publicUrl;
    } else if (target === "header") {
      updateData.headerImageUrl = publicUrl;
      updateData.letterheadStyle = "GRAPHIC_BANNER";
    } else if (target === "footer") {
      updateData.footerImageUrl = publicUrl;
      updateData.letterheadStyle = "GRAPHIC_BANNER";
    } else if (target === "full") {
      updateData.fullLetterheadUrl = publicUrl;
      updateData.letterheadStyle = "FULL_STATIONERY";

      // Auto-extract header and footer crops using python PIL if image is a full letterhead
      try {
        const headerCropName = `aga-header-extracted-${timestamp}.png`;
        const footerCropName = `aga-footer-extracted-${timestamp}.png`;
        const headerPath = path.join(uploadDir, headerCropName);
        const footerPath = path.join(uploadDir, footerCropName);

        const cropScript = `python3 -c "
from PIL import Image
im = Image.open('${filePath}').convert('RGB')
w, h = im.size
# Find red line around top
header_end = int(h * 0.16)
for y in range(80, int(h * 0.3)):
    non_white = sum(1 for x in range(w) if sum(im.getpixel((x, y))) < 750)
    if non_white > 100:
        header_end = y + 2

header = im.crop((0, 0, w, header_end))
header.save('${headerPath}', 'PNG', optimize=True)

# Find footer
footer_start = int(h * 0.84)
for y in range(h - 1, int(h * 0.7), -1):
    non_white = sum(1 for x in range(w) if sum(im.getpixel((x, y))) < 750)
    if non_white > 50:
        footer_start = y - 2

footer = im.crop((0, footer_start, w, h))
footer.save('${footerPath}', 'PNG', optimize=True)
"`;
        await execAsync(cropScript);
        updateData.headerImageUrl = `/images/company/${headerCropName}`;
        updateData.footerImageUrl = `/images/company/${footerCropName}`;
      } catch (cropErr) {
        console.warn("Auto-extraction warning:", cropErr);
      }
    }

    // Upsert CompanySetting
    const updated = await prisma.companySetting.upsert({
      where: { id: "default" },
      update: updateData,
      create: {
        id: "default",
        ...updateData,
      },
    });

    // Record AuditLog
    await prisma.auditLog.create({
      data: {
        action: target === "logo" ? "UPLOAD_COMPANY_LOGO" : "UPLOAD_LETTERHEAD_ASSET",
        entity: "CompanySetting",
        entityId: "default",
        changes: {
          target,
          filename,
          url: publicUrl,
          uploadedBy: userEmail,
        },
      },
    });

    return NextResponse.json({
      success: true,
      message: target === "logo" ? "Company logo updated successfully." : `Company letterhead ${target} uploaded successfully.`,
      target,
      url: publicUrl,
      settings: {
        letterheadStyle: updated.letterheadStyle,
        logoUrl: updated.logoUrl,
        headerImageUrl: updated.headerImageUrl,
        footerImageUrl: updated.footerImageUrl,
        fullLetterheadUrl: updated.fullLetterheadUrl,
      },
    });
  } catch (error: any) {
    console.error("Upload letterhead error:", error);
    return NextResponse.json(
      { success: false, message: error?.message || "Failed to process upload" },
      { status: 500 }
    );
  }
}

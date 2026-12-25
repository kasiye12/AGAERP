import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir, copyFile, unlink, stat } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { invalidateCompanySettingsCache } from "@/lib/companySettings";
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

function getUploadDirs(subfolder: string) {
  let projectRoot = process.cwd();
  if (projectRoot.includes(".next/standalone")) {
    projectRoot = projectRoot.split(".next/standalone")[0];
    if (projectRoot.endsWith("/")) projectRoot = projectRoot.slice(0, -1);
  }
  const uploadDir = path.join(projectRoot, "public", "images", subfolder);
  const standaloneDir = path.join(projectRoot, ".next", "standalone", "public", "images", subfolder);
  return { projectRoot, uploadDir, standaloneDir };
}

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const userEmail = session?.user?.email || "admin@enterprise.et";

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const target = ((formData.get("target") as string) || "header").toLowerCase(); // "header" | "footer" | "full" | "logo"

    if (!file) {
      return NextResponse.json({ success: false, message: "No file provided for upload" }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    if (buffer.length === 0) {
      return NextResponse.json({ success: false, message: "The uploaded file is empty" }, { status: 400 });
    }

    const { uploadDir, standaloneDir } = getUploadDirs("company");

    await mkdir(uploadDir, { recursive: true });
    try {
      await mkdir(standaloneDir, { recursive: true });
    } catch {
      // Standalone folder mirror fallback
    }

    const timestamp = Date.now();
    const originalName = file.name || "asset";
    const rawExt = originalName.split(".").pop()?.toLowerCase() || "png";

    let finalFilename = `aga-${target}-${timestamp}.png`;
    let finalFilePath = path.join(uploadDir, finalFilename);
    let finalExt = "png";

    // Format handling: PDF rasterization, image conversion (TIFF/BMP/ICO), SVG preservation, or direct raster copy
    if (rawExt === "pdf") {
      // Rasterize page 1 of PDF to 300 DPI high-resolution PNG using pdftoppm
      const tempPdfPath = path.join(uploadDir, `temp-${timestamp}.pdf`);
      const outPrefix = path.join(uploadDir, `aga-${target}-${timestamp}`);
      await writeFile(tempPdfPath, buffer);

      try {
        await execAsync(`pdftoppm -png -r 300 -singlefile "${tempPdfPath}" "${outPrefix}"`);
        finalFilename = `aga-${target}-${timestamp}.png`;
        finalFilePath = `${outPrefix}.png`;
        finalExt = "png";
      } finally {
        try {
          await unlink(tempPdfPath);
        } catch {
          // ignore
        }
      }
    } else if (["tiff", "tif", "bmp", "ico", "jfif", "tga", "psd"].includes(rawExt)) {
      // Convert legacy / desktop / print formats to universally supported PNG using PIL
      const tempRawPath = path.join(uploadDir, `temp-${timestamp}.${rawExt}`);
      await writeFile(tempRawPath, buffer);
      finalFilename = `aga-${target}-${timestamp}.png`;
      finalFilePath = path.join(uploadDir, finalFilename);
      finalExt = "png";

      try {
        const convertScript = `python3 -c "
from PIL import Image
im = Image.open('${tempRawPath}')
if im.mode == 'CMYK':
    im = im.convert('RGB')
elif im.mode not in ('RGB', 'RGBA'):
    im = im.convert('RGBA')
im.save('${finalFilePath}', 'PNG', optimize=True)
"`;
        await execAsync(convertScript);
      } finally {
        try {
          await unlink(tempRawPath);
        } catch {
          // ignore
        }
      }
    } else if (rawExt === "svg") {
      // SVG vector graphics: preserve native SVG for resolution independence
      finalExt = "svg";
      finalFilename = `aga-${target}-${timestamp}.svg`;
      finalFilePath = path.join(uploadDir, finalFilename);
      await writeFile(finalFilePath, buffer);
    } else {
      // Standard web formats: PNG, JPG, JPEG, WEBP, GIF, AVIF
      finalExt = ["jpg", "jpeg"].includes(rawExt) ? "jpg" : rawExt;
      finalFilename = `aga-${target}-${timestamp}.${finalExt}`;
      finalFilePath = path.join(uploadDir, finalFilename);
      await writeFile(finalFilePath, buffer);
    }

    // Mirror the final primary file to standalone directory if it exists
    try {
      const standalonePath = path.join(standaloneDir, finalFilename);
      await copyFile(finalFilePath, standalonePath);
    } catch {
      // ignore standalone copy failures
    }

    // Logo compatibility sync: If logo updated, keep default aga-logo.* updated as well
    if (target === "logo") {
      try {
        if (finalExt === "svg") {
          await copyFile(finalFilePath, path.join(uploadDir, "aga-logo.svg"));
          try {
            await copyFile(finalFilePath, path.join(standaloneDir, "aga-logo.svg"));
          } catch {}
        } else {
          // Convert / copy to aga-logo.png for standard backwards-compatible references
          const defaultPngPath = path.join(uploadDir, "aga-logo.png");
          if (finalExt === "png") {
            await copyFile(finalFilePath, defaultPngPath);
          } else {
            // Convert to PNG for fallback compatibility
            const syncScript = `python3 -c "
from PIL import Image
im = Image.open('${finalFilePath}')
if im.mode == 'CMYK':
    im = im.convert('RGB')
elif im.mode not in ('RGB', 'RGBA'):
    im = im.convert('RGBA')
im.save('${defaultPngPath}', 'PNG', optimize=True)
"`;
            await execAsync(syncScript);
          }
          try {
            await copyFile(defaultPngPath, path.join(standaloneDir, "aga-logo.png"));
          } catch {}
        }
      } catch (logoSyncErr) {
        console.warn("Logo fallback sync warning:", logoSyncErr);
      }
    }

    const publicUrl = `/images/company/${finalFilename}`;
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

      // If full letterhead is a raster/PNG/JPG/WEBP (or converted PDF), auto-extract header and footer strips
      if (finalExt !== "svg") {
        try {
          const headerCropName = `aga-header-extracted-${timestamp}.png`;
          const footerCropName = `aga-footer-extracted-${timestamp}.png`;
          const headerPath = path.join(uploadDir, headerCropName);
          const footerPath = path.join(uploadDir, footerCropName);

          const cropScript = `python3 -c "
from PIL import Image
im = Image.open('${finalFilePath}').convert('RGB')
w, h = im.size

# Find top header boundary (look for dividing line around 12% - 25% height)
header_end = int(h * 0.17)
for y in range(int(h * 0.08), min(int(h * 0.32), h - 1)):
    non_white = sum(1 for x in range(w) if sum(im.getpixel((x, y))) < 750)
    if non_white > int(w * 0.15):
        header_end = y + 4

header = im.crop((0, 0, w, header_end))
header.save('${headerPath}', 'PNG', optimize=True)

# Find bottom footer ribbon boundary (look from bottom up around 75% - 90% height)
footer_start = int(h * 0.84)
for y in range(h - 1, max(int(h * 0.68), 0), -1):
    non_white = sum(1 for x in range(w) if sum(im.getpixel((x, y))) < 750)
    if non_white > int(w * 0.10):
        footer_start = max(0, y - 4)

footer = im.crop((0, footer_start, w, h))
footer.save('${footerPath}', 'PNG', optimize=True)
"`;
          await execAsync(cropScript);

          // Check if extracted files exist and mirror to standalone
          try {
            await copyFile(headerPath, path.join(standaloneDir, headerCropName));
            await copyFile(footerPath, path.join(standaloneDir, footerCropName));
          } catch {}

          updateData.headerImageUrl = `/images/company/${headerCropName}`;
          updateData.footerImageUrl = `/images/company/${footerCropName}`;
        } catch (cropErr) {
          console.warn("Full stationery auto-extraction warning:", cropErr);
        }
      }
    }

    // Upsert CompanySetting in PostgreSQL
    const updated = await prisma.companySetting.upsert({
      where: { id: "default" },
      update: updateData,
      create: {
        id: "default",
        ...updateData,
      },
    });
    invalidateCompanySettingsCache();

    // Record AuditLog
    await prisma.auditLog.create({
      data: {
        action: target === "logo" ? "UPLOAD_COMPANY_LOGO" : "UPLOAD_LETTERHEAD_ASSET",
        entity: "CompanySetting",
        entityId: "default",
        changes: {
          target,
          originalName,
          filename: finalFilename,
          format: finalExt,
          url: publicUrl,
          uploadedBy: userEmail,
        },
      },
    });

    return NextResponse.json({
      success: true,
      message:
        target === "logo"
          ? "Company logo uploaded and synced across all headers, prints, and reports!"
          : `Official letterhead ${target === "header" ? "Header Banner" : target === "footer" ? "Footer Wave Ribbon" : "Stationery"} uploaded and applied successfully!`,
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

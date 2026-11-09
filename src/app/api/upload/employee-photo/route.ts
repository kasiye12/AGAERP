import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir, copyFile, unlink } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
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
    const employeeId = formData.get("employeeId") as string | null;

    if (!file) {
      return NextResponse.json({ success: false, message: "No photo file provided" }, { status: 400 });
    }

    if (!employeeId) {
      return NextResponse.json({ success: false, message: "No employee ID provided" }, { status: 400 });
    }

    const employee = await prisma.employee.findFirst({
      where: {
        OR: [
          { id: employeeId },
          { employeeCode: employeeId },
        ],
      },
      select: { id: true, employeeCode: true, firstName: true, lastName: true },
    });

    if (!employee) {
      return NextResponse.json({ success: false, message: "Employee not found" }, { status: 404 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    if (buffer.length === 0) {
      return NextResponse.json({ success: false, message: "The uploaded file is empty" }, { status: 400 });
    }

    const { uploadDir, standaloneDir } = getUploadDirs("employees");

    await mkdir(uploadDir, { recursive: true });
    try {
      await mkdir(standaloneDir, { recursive: true });
    } catch {}

    const timestamp = Date.now();
    const originalName = file.name || "photo.jpg";
    const rawExt = originalName.split(".").pop()?.toLowerCase() || "jpg";

    let finalFilename = `emp-${employee.employeeCode}-${timestamp}.png`;
    let finalFilePath = path.join(uploadDir, finalFilename);

    if (rawExt === "pdf") {
      const tempPdf = path.join(uploadDir, `temp-${timestamp}.pdf`);
      const outPrefix = path.join(uploadDir, `emp-${employee.employeeCode}-${timestamp}`);
      await writeFile(tempPdf, buffer);
      try {
        await execAsync(`pdftoppm -png -r 300 -singlefile "${tempPdf}" "${outPrefix}"`);
        finalFilename = `emp-${employee.employeeCode}-${timestamp}.png`;
        finalFilePath = `${outPrefix}.png`;
      } finally {
        try {
          await unlink(tempPdf);
        } catch {}
      }
    } else if (["tiff", "tif", "bmp", "ico", "jfif", "tga", "psd"].includes(rawExt)) {
      const tempRaw = path.join(uploadDir, `temp-${timestamp}.${rawExt}`);
      await writeFile(tempRaw, buffer);
      finalFilename = `emp-${employee.employeeCode}-${timestamp}.png`;
      finalFilePath = path.join(uploadDir, finalFilename);
      try {
        const script = `python3 -c "
from PIL import Image
im = Image.open('${tempRaw}')
if im.mode == 'CMYK':
    im = im.convert('RGB')
elif im.mode not in ('RGB', 'RGBA'):
    im = im.convert('RGBA')
im.save('${finalFilePath}', 'PNG', optimize=True)
"`;
        await execAsync(script);
      } finally {
        try {
          await unlink(tempRaw);
        } catch {}
      }
    } else {
      const ext = ["jpg", "jpeg"].includes(rawExt) ? "jpg" : rawExt;
      finalFilename = `emp-${employee.employeeCode}-${timestamp}.${ext}`;
      finalFilePath = path.join(uploadDir, finalFilename);
      await writeFile(finalFilePath, buffer);
    }

    // Mirror to standalone directory
    try {
      await copyFile(finalFilePath, path.join(standaloneDir, finalFilename));
    } catch {}

    const publicUrl = `/images/employees/${finalFilename}`;

    // Update Employee record
    await prisma.employee.update({
      where: { id: employee.id },
      data: { photoUrl: publicUrl },
    });

    // AuditLog
    await prisma.auditLog.create({
      data: {
        action: "UPLOAD_EMPLOYEE_PHOTO",
        entity: "Employee",
        entityId: employee.id,
        changes: {
          employeeCode: employee.employeeCode,
          photoUrl: publicUrl,
          uploadedBy: userEmail,
        },
      },
    });

    return NextResponse.json({
      success: true,
      message: `Employee photo for ${employee.firstName} ${employee.lastName} (${employee.employeeCode}) uploaded successfully!`,
      photoUrl: publicUrl,
    });
  } catch (error: any) {
    console.error("Employee photo upload error:", error);
    return NextResponse.json(
      { success: false, message: error?.message || "Failed to upload employee photo" },
      { status: 500 }
    );
  }
}

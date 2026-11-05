import { prisma } from "@/lib/prisma";
import { OfficialLettersClientView } from "./OfficialLettersClientView";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";

export const dynamic = "force-dynamic";

export default async function OfficialLettersPage({
  searchParams,
}: {
  searchParams: Promise<{
    employeeId?: string;
    template?: string;
    name?: string;
    position?: string;
    dept?: string;
  }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId)
    : null;

  const letterWhere = accessibleProjectIds !== null
    ? {
        OR: [
          { employeeId: null },
          { employee: { OR: [{ projectId: null }, { projectId: { in: accessibleProjectIds } }] } },
        ],
      }
    : undefined;

  const employeeWhere = accessibleProjectIds !== null
    ? { OR: [{ projectId: null }, { projectId: { in: accessibleProjectIds } }] }
    : undefined;

  const { employeeId, template, name, position, dept } = await searchParams;

  const [letters, employees, companySetting] = await Promise.all([
    prisma.officialLetter.findMany({
      where: letterWhere,
      include: {
        employee: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    }),
    prisma.employee.findMany({
      where: employeeWhere,
      orderBy: {
        firstName: "asc",
      },
    }),
    prisma.companySetting.findUnique({
      where: { id: "default" },
    }),
  ]);

  const serializedLetters = letters.map((l) => {
    let ccs: string[] = [];
    if (l.ccRecipients) {
      try {
        ccs = JSON.parse(l.ccRecipients);
      } catch {
        ccs = [l.ccRecipients];
      }
    }

    return {
      id: l.id,
      referenceNo: l.referenceNo,
      date: l.date.toISOString(),
      dateEt: l.dateEt,
      employeeId: l.employeeId,
      employeeName: l.employee
        ? `${l.employee.firstName} ${l.employee.lastName}`
        : l.recipientName,
      employeeCode: l.employee?.employeeCode || null,
      recipientName: l.recipientName,
      recipientAddress: l.recipientAddress,
      letterType: l.letterType,
      subject: l.subject,
      bodyText: l.bodyText,
      signatoryName: l.signatoryName,
      signatoryTitle: l.signatoryTitle,
      ccRecipients: ccs,
      status: l.status,
      createdAt: l.createdAt.toISOString(),
    };
  });

  const serializedEmployees = employees.map((e) => ({
    id: e.id,
    employeeCode: e.employeeCode,
    firstName: e.firstName,
    lastName: e.lastName,
    nameAmharic: e.nameAmharic || null,
    department: e.department,
    departmentAmharic: e.departmentAmharic || null,
    position: e.position,
    positionAmharic: e.positionAmharic || null,
    basicSalary: Number(e.basicSalary || 0),
    hireDate: e.hireDate.toISOString(),
    status: e.status,
  }));

  const letterheadSettings = {
    companyNameEn: companySetting?.companyNameEn || "GENERAL CONTRACTOR & ENGINEERING ENTERPRISE",
    companyNameAm: companySetting?.companyNameAm || "ጠቅላይ ተቋራጭና ኢንጂነሪንግ ኢንተርፕራይዝ",
    grade: companySetting?.grade || "Grade 1 General Contractor (GC-1 / BC-1)",
    tinNumber: companySetting?.tinNumber || "0048192841",
    vatNumber: companySetting?.vatNumber || "9812749102",
    phone: companySetting?.phone || "+251 11-663-12-60 / +251 11-662-00-86",
    fax: companySetting?.fax || "0116-63-12-63",
    poBox: companySetting?.poBox || "190038",
    email: companySetting?.email || "info@enterprise.et",
    address: companySetting?.address || "Bole Sub-City, Addis Ababa, Ethiopia",
    mottoEn: companySetting?.mottoEn || "Striving for Building The Future",
    showIsoBadges: companySetting?.showIsoBadges ?? true,
    showAmharicHeader: companySetting?.showAmharicHeader ?? true,
    showFooterSwoosh: companySetting?.showFooterSwoosh ?? true,
    showWatermark: companySetting?.showWatermark ?? false,
    watermarkText: companySetting?.watermarkText || "OFFICIAL",
    headerAccentColor: companySetting?.headerAccentColor || "#dc2626",
    hrSignatoryName: companySetting?.hrSignatoryName || "አቶ አበበ ከበደ",
    hrSignatoryTitle:
      companySetting?.hrSignatoryTitle || "የሰው ኃይል አስተዳደርና ልማት መምሪያ ኃላፊ",
    letterheadStyle: companySetting?.letterheadStyle || "GRAPHIC_BANNER",
    headerImageUrl: companySetting?.headerImageUrl || "/images/company/aga-header.png",
    footerImageUrl: companySetting?.footerImageUrl || "/images/company/aga-footer.png",
    fullLetterheadUrl: companySetting?.fullLetterheadUrl || "/images/company/aga-letterhead-full.png",
  };

  return (
    <OfficialLettersClientView
      initialLetters={serializedLetters}
      employees={serializedEmployees}
      settings={letterheadSettings}
      preselectedEmployeeId={employeeId || null}
      preselectedTemplateId={template || null}
      prefilledRecipientName={name || null}
      prefilledPosition={position || null}
      prefilledDepartment={dept || null}
    />
  );
}

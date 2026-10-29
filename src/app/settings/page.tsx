import { prisma } from "@/lib/prisma";
import { SettingsClientView } from "./SettingsClientView";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const [
    auditLogs,
    projectCount,
    activeProjectCount,
    employeeCount,
    poCount,
    docCount,
    subcontractorCount,
    certCount,
    totalAuditCount,
    userCount,
    roleCount,
    companySetting,
  ] = await Promise.all([
    prisma.auditLog.findMany({
      take: 50,
      orderBy: {
        timestamp: "desc",
      },
      include: {
        user: true,
      },
    }),
    prisma.project.count(),
    prisma.project.count({ where: { status: "ACTIVE" } }),
    prisma.employee.count(),
    prisma.purchaseOrder.count(),
    prisma.documentRecord.count(),
    prisma.subContractor.count(),
    prisma.paymentCertificate.count(),
    prisma.auditLog.count(),
    prisma.user.count(),
    prisma.role.count(),
    prisma.companySetting.findUnique({
      where: { id: "default" },
    }),
  ]);

  const serializedLogs = auditLogs.map((l) => ({
    id: l.id,
    action: l.action,
    entity: l.entity,
    entityId: l.entityId || null,
    userId: l.userId || null,
    userName:
      l.user?.username ||
      (l.userId ? `User #${l.userId.slice(0, 6)}` : "System Daemon"),
    timestamp: l.timestamp.toISOString(),
    changes: l.changes,
  }));

  const metrics = {
    projectCount,
    activeProjectCount,
    employeeCount,
    poCount,
    docCount,
    subcontractorCount,
    certCount,
    totalAuditCount,
    userCount,
    roleCount,
  };

  const serializedSettings = {
    companyNameEn: companySetting?.companyNameEn || "GENERAL CONTRACTOR & ENGINEERING ENTERPRISE",
    companyNameAm: companySetting?.companyNameAm || "ጠቅላይ ተቋራጭና ኢንጂነሪንግ ኢንተርፕራይዝ",
    grade: companySetting?.grade || "Grade 1 General Contractor (GC-1 / BC-1)",
    tinNumber: companySetting?.tinNumber || "0048192841",
    vatNumber: companySetting?.vatNumber || "9812749102",
    phone:
      companySetting?.phone ||
      "+251 11-663-12-60 / +251 11-662-00-86 / +251 11-639-13-69",
    fax: companySetting?.fax || "0116-63-12-63",
    poBox: companySetting?.poBox || "190038",
    email: companySetting?.email || "info@contractor.et",
    address: companySetting?.address || "Bole Sub-City, Addis Ababa, Ethiopia",
    mottoEn: companySetting?.mottoEn || "Building Excellence, Managing Growth.",
    mottoAm: companySetting?.mottoAm || "የጥራት ሥራ አመራረት የተከበረ",
    vatRate: Number(companySetting?.vatRate || 15.0),
    whtRate: Number(companySetting?.whtRate || 3.0),
    whtNonTinRate: Number(companySetting?.whtNonTinRate || 30.0),
    pensionEmpRate: Number(companySetting?.pensionEmpRate || 7.0),
    pensionOrgRate: Number(companySetting?.pensionOrgRate || 11.0),
    retentionRate: Number(companySetting?.retentionRate || 5.0),
    defaultSignatoryName:
      companySetting?.defaultSignatoryName || "ኢንጂነር ተስፋዬ ወልዴ",
    defaultSignatoryTitle:
      companySetting?.defaultSignatoryTitle || "ዋና ሥራ አስኪያጅ (General Manager)",
    hrSignatoryName: companySetting?.hrSignatoryName || "አቶ አበበ ከበደ",
    hrSignatoryTitle:
      companySetting?.hrSignatoryTitle || "የሰው ኃይል አስተዳደርና ልማት መምሪያ ኃላፊ",
    showIsoBadges: companySetting?.showIsoBadges ?? true,
    showAmharicHeader: companySetting?.showAmharicHeader ?? true,
    showFooterSwoosh: companySetting?.showFooterSwoosh ?? true,
    showWatermark: companySetting?.showWatermark ?? false,
    watermarkText: companySetting?.watermarkText || "OFFICIAL",
    headerAccentColor: companySetting?.headerAccentColor || "#f59e0b",
    refPrefix: companySetting?.refPrefix || "AGA/ERP/",
    letterheadStyle: companySetting?.letterheadStyle || "GRAPHIC_BANNER",
    logoUrl: companySetting?.logoUrl || "/images/company/aga-logo.png",
    headerImageUrl: companySetting?.headerImageUrl || "/images/company/aga-header.png",
    footerImageUrl: companySetting?.footerImageUrl || "/images/company/aga-footer.png",
    fullLetterheadUrl: companySetting?.fullLetterheadUrl || "/images/company/aga-letterhead-full.png",
  };

  return (
    <SettingsClientView
      auditLogs={serializedLogs}
      metrics={metrics}
      initialSettings={serializedSettings}
    />
  );
}

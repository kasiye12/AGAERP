import { prisma } from "@/lib/prisma";
import { SettingsClientView } from "./SettingsClientView";

export const dynamic = "force-dynamic";

function extractSqlServerEndpoint(dbUrl?: string): string {
  if (!dbUrl) return "localhost:1433";
  const match = dbUrl.match(/sqlserver:\/\/([^;:/]+)(?::(\d+))?/i);
  if (match) {
    return `${match[1]}:${match[2] || "1433"}`;
  }
  return "localhost:1433";
}

export default async function SettingsPage() {
  const dbStart = Date.now();
  const sqlMetaPromise = prisma.$queryRaw<
    Array<{ ver: string; dbName: string; serverName: string; schemaName: string }>
  >`SELECT @@VERSION AS ver, DB_NAME() AS dbName, @@SERVERNAME AS serverName, SCHEMA_NAME() AS schemaName`
    .then((rows) => ({ ok: true as const, rows, latencyMs: Date.now() - dbStart }))
    .catch(() => ({ ok: false as const, rows: [] as any[], latencyMs: Date.now() - dbStart }));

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
    sqlMeta,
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
    sqlMetaPromise,
  ]);

  const rawVer = String(sqlMeta.rows?.[0]?.ver || "").split("\n")[0].trim();
  const yearMatch = rawVer.match(/Microsoft SQL Server\s+(\d{4})/);
  const dbHealth = {
    healthy: sqlMeta.ok,
    latencyMs: sqlMeta.latencyMs,
    engineLabel: yearMatch ? `SQL Server ${yearMatch[1]}` : "Microsoft SQL Server",
    versionDetail: rawVer || "Microsoft SQL Server Engine",
    databaseName: String(sqlMeta.rows?.[0]?.dbName || "tnt_erp"),
    serverName: String(sqlMeta.rows?.[0]?.serverName || "localhost"),
    schemaName: String(sqlMeta.rows?.[0]?.schemaName || "dbo"),
    endpoint: extractSqlServerEndpoint(process.env.DATABASE_URL),
  };

  const serializedLogs = auditLogs.map((l) => {
    let parsedChanges: any = l.changes;
    if (typeof l.changes === "string") {
      try {
        parsedChanges = JSON.parse(l.changes);
      } catch {
        parsedChanges = l.changes;
      }
    }
    return {
      id: l.id,
      action: l.action,
      entity: l.entity,
      entityId: l.entityId || null,
      userId: l.userId || null,
      userName:
        l.user?.username ||
        (l.userId ? `User #${l.userId.slice(0, 6)}` : "System Daemon"),
      timestamp: l.timestamp.toISOString(),
      changes: parsedChanges,
    };
  });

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
    dbHealth,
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

import { cache } from "react";
import { prisma } from "@/lib/prisma";

export interface CompanySettingsData {
  id: string;
  companyNameEn: string;
  companyNameAm: string;
  grade: string;
  tinNumber: string;
  vatNumber: string;
  phone: string;
  fax: string;
  poBox: string;
  email: string;
  address: string;
  mottoEn: string;
  mottoAm: string;
  vatRate: number;
  whtRate: number;
  whtNonTinRate: number;
  pensionEmpRate: number;
  pensionOrgRate: number;
  retentionRate: number;
  defaultSignatoryName: string;
  defaultSignatoryTitle: string;
  hrSignatoryName: string;
  hrSignatoryTitle: string;
  letterheadStyle: string;
  logoUrl: string;
  headerImageUrl: string;
  footerImageUrl: string;
  fullLetterheadUrl: string;
  showIsoBadges: boolean;
  showAmharicHeader: boolean;
  showFooterSwoosh: boolean;
  showWatermark: boolean;
  watermarkText: string;
  headerAccentColor: string;
  refPrefix: string;
}

export const DEFAULT_COMPANY_SETTINGS: CompanySettingsData = {
  id: "default",
  companyNameEn: "TNT CONSTRUCTION & TRADING",
  companyNameAm: "ቲኤንቲ ኮንስትራክሽንና ንግድ ሥራዎች",
  grade: "Grade 1 General Contractor (GC-1 / BC-1)",
  tinNumber: "0048192841",
  vatNumber: "9812749102",
  phone: "+251 11-663-12-60 / +251 11-662-00-86 / +251 11-639-13-69",
  fax: "0116-63-12-63",
  poBox: "190038",
  email: "info@tntconstruction.et",
  address: "Bole Sub-City, Addis Ababa, Ethiopia",
  mottoEn: "Striving for Building The Future",
  mottoAm: "የጥራት ሥራ አመራረት የተከበረ",
  vatRate: 15.0,
  whtRate: 3.0,
  whtNonTinRate: 30.0,
  pensionEmpRate: 7.0,
  pensionOrgRate: 11.0,
  retentionRate: 5.0,
  defaultSignatoryName: "ኢንጂነር ተስፋዬ ወልዴ",
  defaultSignatoryTitle: "ዋና ሥራ አስኪያጅ (General Manager)",
  hrSignatoryName: "አቶ አበበ ከበደ",
  hrSignatoryTitle: "የሰው ኃይል አስተዳደርና ልማት መምሪያ ኃላፊ (HR Director)",
  letterheadStyle: "GRAPHIC_BANNER",
  logoUrl: "/images/company/aga-logo-1794228176264.png?t=1794228176278",
  headerImageUrl: "/images/company/aga-header-1794221964807.png?t=1794221964816",
  footerImageUrl: "/images/company/aga-footer-extracted-1794221674442.png?t=1794221964816",
  fullLetterheadUrl: "/images/company/aga-full-1794221674442.png?t=1794221964816",
  showIsoBadges: true,
  showAmharicHeader: true,
  showFooterSwoosh: true,
  showWatermark: false,
  watermarkText: "CONFIDENTIAL",
  headerAccentColor: "#2563eb",
  refPrefix: "TNT/HR/",
};

/**
 * Cached server-side retriever for company configuration.
 * Pulls the single active CompanySetting record from PostgreSQL,
 * falling back gracefully to DEFAULT_COMPANY_SETTINGS.
 */
export const getCompanySettings = cache(async (): Promise<CompanySettingsData> => {
  try {
    const setting = await prisma.companySetting.findFirst();
    if (!setting) return DEFAULT_COMPANY_SETTINGS;

    return {
      id: setting.id || DEFAULT_COMPANY_SETTINGS.id,
      companyNameEn: setting.companyNameEn || DEFAULT_COMPANY_SETTINGS.companyNameEn,
      companyNameAm: setting.companyNameAm || DEFAULT_COMPANY_SETTINGS.companyNameAm,
      grade: setting.grade || DEFAULT_COMPANY_SETTINGS.grade,
      tinNumber: setting.tinNumber || DEFAULT_COMPANY_SETTINGS.tinNumber,
      vatNumber: setting.vatNumber || DEFAULT_COMPANY_SETTINGS.vatNumber,
      phone: setting.phone || DEFAULT_COMPANY_SETTINGS.phone,
      fax: setting.fax || DEFAULT_COMPANY_SETTINGS.fax,
      poBox: setting.poBox || DEFAULT_COMPANY_SETTINGS.poBox,
      email: setting.email || DEFAULT_COMPANY_SETTINGS.email,
      address: setting.address || DEFAULT_COMPANY_SETTINGS.address,
      mottoEn: setting.mottoEn || DEFAULT_COMPANY_SETTINGS.mottoEn,
      mottoAm: setting.mottoAm || DEFAULT_COMPANY_SETTINGS.mottoAm,
      vatRate: Number(setting.vatRate ?? DEFAULT_COMPANY_SETTINGS.vatRate),
      whtRate: Number(setting.whtRate ?? DEFAULT_COMPANY_SETTINGS.whtRate),
      whtNonTinRate: Number(setting.whtNonTinRate ?? DEFAULT_COMPANY_SETTINGS.whtNonTinRate),
      pensionEmpRate: Number(setting.pensionEmpRate ?? DEFAULT_COMPANY_SETTINGS.pensionEmpRate),
      pensionOrgRate: Number(setting.pensionOrgRate ?? DEFAULT_COMPANY_SETTINGS.pensionOrgRate),
      retentionRate: Number(setting.retentionRate ?? DEFAULT_COMPANY_SETTINGS.retentionRate),
      defaultSignatoryName: setting.defaultSignatoryName || DEFAULT_COMPANY_SETTINGS.defaultSignatoryName,
      defaultSignatoryTitle: setting.defaultSignatoryTitle || DEFAULT_COMPANY_SETTINGS.defaultSignatoryTitle,
      hrSignatoryName: setting.hrSignatoryName || DEFAULT_COMPANY_SETTINGS.hrSignatoryName,
      hrSignatoryTitle: setting.hrSignatoryTitle || DEFAULT_COMPANY_SETTINGS.hrSignatoryTitle,
      letterheadStyle: setting.letterheadStyle || DEFAULT_COMPANY_SETTINGS.letterheadStyle,
      logoUrl: setting.logoUrl || DEFAULT_COMPANY_SETTINGS.logoUrl,
      headerImageUrl: setting.headerImageUrl || DEFAULT_COMPANY_SETTINGS.headerImageUrl,
      footerImageUrl: setting.footerImageUrl || DEFAULT_COMPANY_SETTINGS.footerImageUrl,
      fullLetterheadUrl: setting.fullLetterheadUrl || DEFAULT_COMPANY_SETTINGS.fullLetterheadUrl,
      showIsoBadges: setting.showIsoBadges ?? DEFAULT_COMPANY_SETTINGS.showIsoBadges,
      showAmharicHeader: setting.showAmharicHeader ?? DEFAULT_COMPANY_SETTINGS.showAmharicHeader,
      showFooterSwoosh: setting.showFooterSwoosh ?? DEFAULT_COMPANY_SETTINGS.showFooterSwoosh,
      showWatermark: setting.showWatermark ?? DEFAULT_COMPANY_SETTINGS.showWatermark,
      watermarkText: setting.watermarkText || DEFAULT_COMPANY_SETTINGS.watermarkText,
      headerAccentColor: setting.headerAccentColor || DEFAULT_COMPANY_SETTINGS.headerAccentColor,
      refPrefix: setting.refPrefix || DEFAULT_COMPANY_SETTINGS.refPrefix,
    };
  } catch (error) {
    console.error("Error fetching company settings:", error);
    return DEFAULT_COMPANY_SETTINGS;
  }
});

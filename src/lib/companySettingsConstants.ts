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

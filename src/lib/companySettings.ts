import { cache } from "react";
import { prisma } from "@/lib/prisma";
import {
  CompanySettingsData,
  DEFAULT_COMPANY_SETTINGS,
} from "./companySettingsConstants";

export type { CompanySettingsData };
export { DEFAULT_COMPANY_SETTINGS };

const SETTINGS_CACHE_TTL_MS = 60_000;
let cachedSettings: { data: CompanySettingsData; expiresAt: number } | null = null;

export function invalidateCompanySettingsCache() {
  cachedSettings = null;
}

/**
 * Cached server-side retriever for company configuration.
 * Uses both a 60s cross-request in-memory TTL cache and React per-request cache().
 */
export const getCompanySettings = cache(async (): Promise<CompanySettingsData> => {
  if (cachedSettings && Date.now() < cachedSettings.expiresAt) {
    return cachedSettings.data;
  }

  try {
    const setting = await prisma.companySetting.findFirst();
    if (!setting) return DEFAULT_COMPANY_SETTINGS;

    const mapped: CompanySettingsData = {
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
    cachedSettings = { data: mapped, expiresAt: Date.now() + SETTINGS_CACHE_TTL_MS };
    return mapped;
  } catch (error) {
    console.error("Error fetching company settings:", error);
    return DEFAULT_COMPANY_SETTINGS;
  }
});

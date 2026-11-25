"use client";

import { useState, useEffect } from "react";
import { CompanySettingsData, DEFAULT_COMPANY_SETTINGS } from "@/lib/companySettingsConstants";

export type { CompanySettingsData };

export type PartialCompanySettings = {
  [K in keyof CompanySettingsData]?: CompanySettingsData[K] | null;
};

function sanitizeSettings(
  partial?: PartialCompanySettings | null
): Partial<CompanySettingsData> {
  if (!partial) return {};
  const cleaned: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(partial)) {
    if (v !== null && v !== undefined) {
      cleaned[k] = v;
    }
  }
  return cleaned as Partial<CompanySettingsData>;
}

let globalSettingsCache: CompanySettingsData | null = null;
let hasFetchedServerSettings = false;
let isFetchingSettings = false;

/**
 * Dispatches an event across the client application whenever the company profile
 * is modified in the System Settings module, instantly updating all open reports,
 * vouchers, modals, and certificates without requiring a reload.
 */
export function dispatchCompanySettingsUpdate(updatedSettings: PartialCompanySettings) {
  if (typeof window !== "undefined") {
    try {
      const merged: CompanySettingsData = {
        ...(globalSettingsCache || DEFAULT_COMPANY_SETTINGS),
        ...sanitizeSettings(updatedSettings),
      };
      globalSettingsCache = merged;
      hasFetchedServerSettings = true;
      localStorage.setItem("tnt_company_settings", JSON.stringify(merged));
      window.dispatchEvent(
        new CustomEvent("company-settings-updated", { detail: merged })
      );
    } catch {
      // LocalStorage access fallback
    }
  }
}

/**
 * Client hook that provides centralized, real-time company settings.
 * Synchronizes with PostgreSQL `CompanySetting` table via `/api/company/settings`
 * and updates dynamically whenever settings are saved.
 */
export function useCompanySettings(
  initialSettings?: PartialCompanySettings | null
): CompanySettingsData {
  const [settings, setSettings] = useState<CompanySettingsData>(() => {
    const cleanedInitial = sanitizeSettings(initialSettings);
    if (globalSettingsCache) {
      return {
        ...DEFAULT_COMPANY_SETTINGS,
        ...cleanedInitial,
        ...globalSettingsCache,
      };
    }
    if (typeof window !== "undefined") {
      try {
        const stored = localStorage.getItem("tnt_company_settings");
        if (stored) {
          const parsed = sanitizeSettings(JSON.parse(stored));
          return {
            ...DEFAULT_COMPANY_SETTINGS,
            ...parsed,
            ...cleanedInitial,
          };
        }
      } catch {
        // LocalStorage fallback
      }
    }
    return { ...DEFAULT_COMPANY_SETTINGS, ...cleanedInitial };
  });

  // Listen for real-time company settings updates
  useEffect(() => {
    function handleUpdate(e: Event) {
      const customEvent = e as CustomEvent<CompanySettingsData>;
      if (customEvent.detail) {
        setSettings((prev) => ({
          ...prev,
          ...sanitizeSettings(customEvent.detail),
        }));
      }
    }

    if (typeof window !== "undefined") {
      window.addEventListener("company-settings-updated", handleUpdate);
      return () => {
        window.removeEventListener("company-settings-updated", handleUpdate);
      };
    }
  }, []);

  // Sync client-side cache with the centralized PostgreSQL settings API once per session
  useEffect(() => {
    if (typeof window === "undefined") return;

    if (!hasFetchedServerSettings && !isFetchingSettings) {
      isFetchingSettings = true;
      fetch("/api/company/settings", { cache: "no-store" })
        .then((res) => res.json())
        .then((data) => {
          if (data?.settings) {
            const fresh: CompanySettingsData = {
              ...DEFAULT_COMPANY_SETTINGS,
              ...sanitizeSettings(data.settings),
            };
            globalSettingsCache = fresh;
            hasFetchedServerSettings = true;
            try {
              localStorage.setItem("tnt_company_settings", JSON.stringify(fresh));
            } catch {}
            setSettings(fresh);
            window.dispatchEvent(
              new CustomEvent("company-settings-updated", { detail: fresh })
            );
          }
        })
        .catch((err) => {
          console.warn("Could not load dynamic company settings:", err);
        })
        .finally(() => {
          isFetchingSettings = false;
        });
    }
  }, []);

  return settings;
}

"use client";

import React, { createContext, useContext, useEffect, useState, useMemo } from "react";

export type ThemeMode = "light" | "dark" | "system" | "high-contrast";
export type AccentColor = "blue" | "emerald" | "indigo" | "amber" | "rose" | "slate";
export type DisplayDensity = "compact" | "comfortable" | "spacious";
export type FontScale = "90" | "100" | "110" | "120";
export type LayoutWidth = "contained" | "fluid";
export type CardStyle = "modern" | "flat" | "glass";

export interface DisplayPreferences {
  theme: ThemeMode;
  accentColor: AccentColor;
  density: DisplayDensity;
  fontScale: FontScale;
  layoutWidth: LayoutWidth;
  cardStyle: CardStyle;
  reducedMotion: boolean;
  lastSavedAt?: string;
  savedDeviceName?: string;
}

export interface DeviceTelemetry {
  type: "mobile" | "tablet" | "desktop" | "ultrawide";
  width: number;
  height: number;
  pixelRatio: number;
  orientation: "landscape" | "portrait";
  touch: boolean;
  colorDepth: number;
  deviceLabel: string;
}

export interface ThemeProviderState {
  theme: "dark" | "light"; // Backward compatibility
  displayTheme: ThemeMode;
  setTheme: (theme: "dark" | "light") => void; // Backward compatibility
  displayPreferences: DisplayPreferences;
  updatePreference: <K extends keyof DisplayPreferences>(
    key: K,
    val: DisplayPreferences[K]
  ) => void;
  saveToCurrentDevice: (deviceName?: string) => { success: boolean; message: string };
  resetToDefaults: () => void;
  exportSettingsJSON: () => string;
  importSettingsJSON: (jsonStr: string) => boolean;
  deviceTelemetry: DeviceTelemetry;
}

const defaultPreferences: DisplayPreferences = {
  theme: "light",
  accentColor: "blue",
  density: "comfortable",
  fontScale: "100",
  layoutWidth: "contained",
  cardStyle: "modern",
  reducedMotion: false,
};

const defaultTelemetry: DeviceTelemetry = {
  type: "desktop",
  width: 1920,
  height: 1080,
  pixelRatio: 1,
  orientation: "landscape",
  touch: false,
  colorDepth: 24,
  deviceLabel: "Standard Workstation",
};

const initialContextState: ThemeProviderState = {
  theme: "light",
  displayTheme: "light",
  setTheme: () => null,
  displayPreferences: defaultPreferences,
  updatePreference: () => null,
  saveToCurrentDevice: () => ({ success: false, message: "" }),
  resetToDefaults: () => null,
  exportSettingsJSON: () => "{}",
  importSettingsJSON: () => false,
  deviceTelemetry: defaultTelemetry,
};

const ThemeProviderContext = createContext<ThemeProviderState>(initialContextState);

const STORAGE_KEY = "aga-erp-display-preferences";
const LEGACY_STORAGE_KEY = "aga-erp-theme";

function detectDevice(): DeviceTelemetry {
  if (typeof window === "undefined") return defaultTelemetry;

  const w = window.innerWidth;
  const h = window.innerHeight;
  const dpr = window.devicePixelRatio || 1;
  const touch = "ontouchstart" in window || navigator.maxTouchPoints > 0;
  const orientation = w > h ? "landscape" : "portrait";
  const depth = window.screen?.colorDepth || 24;

  let type: DeviceTelemetry["type"] = "desktop";
  let label = "Desktop Workstation";

  if (w < 640) {
    type = "mobile";
    label = touch ? "Mobile Smartphone (Touch)" : "Compact Screen";
  } else if (w < 1024) {
    type = "tablet";
    label = touch ? "Site Tablet / Rugged Pad" : "Tablet View";
  } else if (w >= 2000) {
    type = "ultrawide";
    label = "4K / Ultra-Wide Display";
  } else {
    type = "desktop";
    label = "Office Desktop / Laptop";
  }

  return {
    type,
    width: w,
    height: h,
    pixelRatio: Math.round(dpr * 100) / 100,
    orientation,
    touch,
    colorDepth: depth,
    deviceLabel: label,
  };
}

export function ThemeProvider({
  children,
  defaultTheme = "light",
}: {
  children: React.ReactNode;
  defaultTheme?: "dark" | "light";
}) {
  const [preferences, setPreferences] = useState<DisplayPreferences>(defaultPreferences);
  const [deviceTelemetry, setDeviceTelemetry] = useState<DeviceTelemetry>(defaultTelemetry);
  const [mounted, setMounted] = useState(false);

  // Initialize on mount: read from localStorage and detect device
  useEffect(() => {
    setMounted(true);
    setDeviceTelemetry(detectDevice());

    const handleResize = () => {
      setDeviceTelemetry(detectDevice());
    };
    window.addEventListener("resize", handleResize);

    try {
      const rawStored = localStorage.getItem(STORAGE_KEY);
      if (rawStored) {
        const parsed = JSON.parse(rawStored);
        setPreferences({ ...defaultPreferences, ...parsed });
      } else {
        // Fallback to legacy theme if present
        const legacyTheme = (localStorage.getItem(LEGACY_STORAGE_KEY) ||
          localStorage.getItem("tnt-erp-theme")) as "dark" | "light" | null;
        if (legacyTheme) {
          setPreferences((prev) => ({ ...prev, theme: legacyTheme }));
        } else if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
          setPreferences((prev) => ({ ...prev, theme: "dark" }));
        }
      }
    } catch (e) {
      console.warn("Could not load display preferences from localStorage:", e);
    }

    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Compute effective theme (resolving "system")
  const effectiveTheme = useMemo(() => {
    if (preferences.theme === "system") {
      if (typeof window !== "undefined") {
        return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
      }
      return "light";
    }
    return preferences.theme;
  }, [preferences.theme]);

  // Apply CSS classes to documentElement whenever preferences change
  useEffect(() => {
    if (!mounted || typeof window === "undefined") return;

    const root = window.document.documentElement;

    // 1. Theme classes
    root.classList.remove("light", "dark", "high-contrast");
    if (effectiveTheme === "high-contrast") {
      root.classList.add("dark", "high-contrast");
    } else {
      root.classList.add(effectiveTheme);
    }

    // 2. Accent color classes
    root.classList.remove(
      "theme-blue",
      "theme-emerald",
      "theme-indigo",
      "theme-amber",
      "theme-rose",
      "theme-slate"
    );
    root.classList.add(`theme-${preferences.accentColor}`);

    // 3. Density classes
    root.classList.remove("density-compact", "density-comfortable", "density-spacious");
    root.classList.add(`density-${preferences.density}`);

    // 4. Font scale classes
    root.classList.remove("font-scale-90", "font-scale-100", "font-scale-110", "font-scale-120");
    root.classList.add(`font-scale-${preferences.fontScale}`);

    // 5. Layout width classes
    root.classList.remove("layout-contained", "layout-fluid");
    root.classList.add(`layout-${preferences.layoutWidth}`);

    // 6. Card style classes
    root.classList.remove("cards-modern", "cards-flat", "cards-glass");
    root.classList.add(`cards-${preferences.cardStyle}`);

    // Keep legacy localStorage in sync
    localStorage.setItem(
      LEGACY_STORAGE_KEY,
      effectiveTheme === "dark" || effectiveTheme === "high-contrast" ? "dark" : "light"
    );
  }, [preferences, effectiveTheme, mounted]);

  const updatePreference = <K extends keyof DisplayPreferences>(
    key: K,
    val: DisplayPreferences[K]
  ) => {
    setPreferences((prev) => {
      const next = { ...prev, [key]: val };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch (e) {
        console.warn("Failed to persist display preference:", e);
      }
      return next;
    });
  };

  const saveToCurrentDevice = (deviceName?: string) => {
    const timestamp = new Date().toISOString();
    const finalDeviceName =
      deviceName || preferences.savedDeviceName || deviceTelemetry.deviceLabel;

    const updated: DisplayPreferences = {
      ...preferences,
      lastSavedAt: timestamp,
      savedDeviceName: finalDeviceName,
    };

    setPreferences(updated);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return {
        success: true,
        message: `Display profile saved to this device (${finalDeviceName}) successfully!`,
      };
    } catch (e: any) {
      return { success: false, message: e.message || "Failed to write to device storage." };
    }
  };

  const resetToDefaults = () => {
    setPreferences(defaultPreferences);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultPreferences));
    } catch (e) {
      console.warn("Failed to reset display preferences:", e);
    }
  };

  const exportSettingsJSON = () => {
    return JSON.stringify(preferences, null, 2);
  };

  const importSettingsJSON = (jsonStr: string) => {
    try {
      const parsed = JSON.parse(jsonStr);
      const merged = { ...defaultPreferences, ...parsed };
      setPreferences(merged);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
      return true;
    } catch (e) {
      console.error("Invalid JSON configuration for display settings", e);
      return false;
    }
  };

  const value: ThemeProviderState = {
    theme: effectiveTheme === "dark" || effectiveTheme === "high-contrast" ? "dark" : "light",
    displayTheme: preferences.theme,
    setTheme: (t: "dark" | "light") => updatePreference("theme", t),
    displayPreferences: preferences,
    updatePreference,
    saveToCurrentDevice,
    resetToDefaults,
    exportSettingsJSON,
    importSettingsJSON,
    deviceTelemetry,
  };

  return (
    <ThemeProviderContext.Provider value={value}>
      {children}
    </ThemeProviderContext.Provider>
  );
}

export const useTheme = () => {
  const context = useContext(ThemeProviderContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
};

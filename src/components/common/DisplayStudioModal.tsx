"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Monitor,
  Palette,
  Sun,
  Moon,
  Laptop,
  Smartphone,
  Tablet,
  Check,
  RotateCcw,
  Save,
  Download,
  Upload,
  Layers,
  Sliders,
  Type,
  Maximize2,
  Minimize2,
  Sparkles,
  ShieldCheck,
  Eye,
  X,
  Activity,
  CheckCircle2,
} from "lucide-react";
import {
  useTheme,
  ThemeMode,
  AccentColor,
  DisplayDensity,
  FontScale,
  LayoutWidth,
  CardStyle,
} from "@/components/providers/ThemeProvider";

export function DisplayStudioButton() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="p-2 rounded-xl text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus:outline-hidden"
        title="Display & Graphics Style Studio (የማሳያ ቅንብር)"
        aria-label="Display & Graphics Style Studio"
      >
        <div className="relative">
          <Monitor className="w-5 h-5" />
          <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
        </div>
      </button>

      {isOpen && <DisplayStudioModal onClose={() => setIsOpen(false)} />}
    </>
  );
}

export function DisplayStudioModal({ onClose }: { onClose: () => void }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  if (!mounted) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      className="fixed inset-0 z-[9999] overflow-y-auto bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 text-left animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-3xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-auto max-h-[92vh] flex flex-col animate-in zoom-in-95 duration-200">
        <DisplayStudioWorkspace onClose={onClose} isEmbedded={false} />
      </div>
    </div>,
    document.body
  );
}

export function DisplayStudioWorkspace({
  onClose,
  isEmbedded = false,
}: {
  onClose?: () => void;
  isEmbedded?: boolean;
}) {
  const {
    displayPreferences,
    updatePreference,
    saveToCurrentDevice,
    resetToDefaults,
    exportSettingsJSON,
    importSettingsJSON,
    deviceTelemetry,
  } = useTheme();

  const [deviceName, setDeviceName] = useState(
    displayPreferences.savedDeviceName || deviceTelemetry.deviceLabel
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"theme" | "layout" | "device">("theme");

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleSave = () => {
    const res = saveToCurrentDevice(deviceName);
    showToast(res.message);
  };

  const handleReset = () => {
    resetToDefaults();
    showToast("Display preferences reset to factory defaults.");
  };

  const handleExport = () => {
    const json = exportSettingsJSON();
    navigator.clipboard.writeText(json);
    showToast("Display configuration copied to clipboard!");
  };

  const handleImport = () => {
    const jsonStr = prompt("Paste exported display configuration JSON here:");
    if (jsonStr) {
      const ok = importSettingsJSON(jsonStr);
      if (ok) {
        showToast("Display profile imported successfully!");
      } else {
        showToast("Invalid configuration JSON.");
      }
    }
  };

  const accentColors: Array<{ id: AccentColor; name: string; hex: string; bgClass: string }> = [
    { id: "blue", name: "Corporate Sapphire", hex: "#2563eb", bgClass: "bg-blue-600" },
    { id: "emerald", name: "Infrastructure Green", hex: "#059669", bgClass: "bg-emerald-600" },
    { id: "indigo", name: "Executive Indigo", hex: "#4f46e5", bgClass: "bg-indigo-600" },
    { id: "amber", name: "Plant & Heavy Safety", hex: "#d97706", bgClass: "bg-amber-600" },
    { id: "rose", name: "Strategic Crimson", hex: "#e11d48", bgClass: "bg-rose-600" },
    { id: "slate", name: "Titanium Industrial", hex: "#475569", bgClass: "bg-slate-600" },
  ];

  const themes: Array<{
    id: ThemeMode;
    labelEn: string;
    labelAm: string;
    icon: any;
    desc: string;
  }> = [
    {
      id: "light",
      labelEn: "Daylight Corporate",
      labelAm: "ቀን (ብሩህ)",
      icon: Sun,
      desc: "Clean high-contrast office day mode with crisp paper whites.",
    },
    {
      id: "dark",
      labelEn: "Midnight Slate",
      labelAm: "ጨለማ (ድንግዝግዝ)",
      icon: Moon,
      desc: "Dark background (#0b0f19) optimized for low-light & battery saving.",
    },
    {
      id: "system",
      labelEn: "Device Auto",
      labelAm: "የመሣሪያው ሁነታ",
      icon: Laptop,
      desc: "Synchronizes automatically with your OS or device daylight settings.",
    },
    {
      id: "high-contrast",
      labelEn: "Outdoor Sunlit / High Contrast",
      labelAm: "ከፍተኛ ንፅፅር (የፀሐይ ብርሃን)",
      icon: Eye,
      desc: "Pure black & amber yellow borders for construction site sunlight visibility (WCAG AAA).",
    },
  ];

  const devicePresets: Array<{
    id: string;
    title: string;
    amharic: string;
    icon: any;
    theme: ThemeMode;
    accentColor: AccentColor;
    density: DisplayDensity;
    fontScale: FontScale;
    layoutWidth: LayoutWidth;
    cardStyle: CardStyle;
    desc: string;
  }> = [
    {
      id: "mobile",
      title: "Field Mobile",
      amharic: "ተንቀሳቃሽ ስልክ",
      icon: Smartphone,
      theme: "light",
      accentColor: "amber",
      density: "comfortable",
      fontScale: "100",
      layoutWidth: "contained",
      cardStyle: "modern",
      desc: "Daylight • Amber • 100% Zoom",
    },
    {
      id: "tablet",
      title: "Site Tablet (Sunlit)",
      amharic: "የሳይት ታብሌት",
      icon: Tablet,
      theme: "high-contrast",
      accentColor: "emerald",
      density: "spacious",
      fontScale: "110",
      layoutWidth: "contained",
      cardStyle: "flat",
      desc: "Sunlit WCAG AAA • 110% Zoom • Touch",
    },
    {
      id: "office",
      title: "Office Accounting",
      amharic: "የቢሮ ዴስክቶፕ",
      icon: Laptop,
      theme: "light",
      accentColor: "blue",
      density: "compact",
      fontScale: "100",
      layoutWidth: "contained",
      cardStyle: "modern",
      desc: "Daylight • Sapphire Blue • Compact Tables",
    },
    {
      id: "ultrawide",
      title: "4K Operations Rig",
      amharic: "4K ባለብዙ ማሳያ",
      icon: Monitor,
      theme: "dark",
      accentColor: "indigo",
      density: "compact",
      fontScale: "100",
      layoutWidth: "fluid",
      cardStyle: "glass",
      desc: "Midnight Slate • 98% Ultra-Wide • Glass",
    },
  ];

  const handleApplyPreset = (preset: (typeof devicePresets)[0]) => {
    updatePreference("theme", preset.theme);
    updatePreference("accentColor", preset.accentColor);
    updatePreference("density", preset.density);
    updatePreference("fontScale", preset.fontScale);
    updatePreference("layoutWidth", preset.layoutWidth);
    updatePreference("cardStyle", preset.cardStyle);
    showToast(`Activated ${preset.title} Preset (${preset.amharic})`);
  };

  const containerClasses = isEmbedded
    ? "w-full bg-white dark:bg-slate-900 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col text-left"
    : "w-full h-full flex flex-col text-left";

  return (
    <div className={containerClasses}>
      {/* Header Bar */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 shrink-0">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-blue-600 text-white rounded-xl shadow-xs">
            <Monitor className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              Display &amp; Graphics Style Studio
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 font-bold">
                Device Engine
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-serif">
              የማሳያ፣ የግራፊክስ ቀለም እና የስኬል ቅንብር • Save display settings to any device
            </p>
          </div>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

        {/* Tab Navigation Strip */}
        <div className="flex items-center gap-2 px-6 pt-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold shrink-0">
          <button
            onClick={() => setActiveTab("theme")}
            className={`pb-2.5 px-3 border-b-2 flex items-center gap-1.5 transition-colors ${
              activeTab === "theme"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
            }`}
          >
            <Palette className="w-4 h-4" />
            <span>Theme &amp; Accent Graphics</span>
          </button>
          <button
            onClick={() => setActiveTab("layout")}
            className={`pb-2.5 px-3 border-b-2 flex items-center gap-1.5 transition-colors ${
              activeTab === "layout"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
            }`}
          >
            <Sliders className="w-4 h-4" />
            <span>Density, Scaling &amp; Layout</span>
          </button>
          <button
            onClick={() => setActiveTab("device")}
            className={`pb-2.5 px-3 border-b-2 flex items-center gap-1.5 transition-colors ${
              activeTab === "device"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Device Telemetry &amp; Persistence</span>
          </button>
        </div>

        {/* Main Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs text-slate-700 dark:text-slate-300">
          {/* Quick 1-Click Device Presets Ribbon */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5 text-xs">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                1-Click Device Presets (ፈጣን የተዘጋጁ የማሳያ ሁነታዎች)
              </span>
              <span className="text-[10px] text-slate-400 font-mono">Instant Multi-Setting</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {devicePresets.map((dp) => {
                const Icon = dp.icon;
                const isActive =
                  displayPreferences.theme === dp.theme &&
                  displayPreferences.accentColor === dp.accentColor &&
                  displayPreferences.density === dp.density &&
                  displayPreferences.layoutWidth === dp.layoutWidth;
                return (
                  <button
                    key={dp.id}
                    type="button"
                    onClick={() => handleApplyPreset(dp)}
                    className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                      isActive
                        ? "border-blue-600 bg-blue-50/80 dark:bg-blue-950/60 ring-2 ring-blue-500/30"
                        : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div
                        className={`p-1.5 rounded-lg ${
                          isActive
                            ? "bg-blue-600 text-white"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      {isActive && (
                        <span className="text-[9px] font-bold text-blue-600 dark:text-blue-400 font-mono">
                          Active
                        </span>
                      )}
                    </div>
                    <div className="font-bold text-slate-900 dark:text-white text-[11px] truncate">
                      {dp.title}
                    </div>
                    <div className="text-[9px] text-slate-400 font-serif truncate">{dp.amharic}</div>
                    <div className="text-[9px] text-slate-500 mt-1 leading-tight line-clamp-1">
                      {dp.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* TAB 1: THEME & COLOR ACCENTS */}
          {activeTab === "theme" && (
            <div className="space-y-6">
              {/* Theme Mode Grid */}
              <div className="space-y-3">
                <label className="font-bold text-slate-900 dark:text-white flex items-center justify-between">
                  <span>Visual Theme Mode (የስርዓት ሁነታ)</span>
                  <span className="text-[11px] font-normal text-slate-400">
                    Instant GPU accelerated switch
                  </span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {themes.map((t) => {
                    const isSelected = displayPreferences.theme === t.id;
                    const Icon = t.icon;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => updatePreference("theme", t.id)}
                        className={`p-3.5 rounded-xl border text-left transition-all relative cursor-pointer ${
                          isSelected
                            ? "border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 shadow-xs ring-2 ring-blue-500/20"
                            : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900"
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-2.5">
                            <div
                              className={`p-2 rounded-lg ${
                                isSelected
                                  ? "bg-blue-600 text-white"
                                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                              }`}
                            >
                              <Icon className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="font-bold text-slate-900 dark:text-white">
                                {t.labelEn}
                              </div>
                              <div className="text-[11px] text-slate-500 font-serif">
                                {t.labelAm}
                              </div>
                            </div>
                          </div>
                          {isSelected && (
                            <span className="p-1 rounded-full bg-blue-600 text-white">
                              <Check className="w-3 h-3" />
                            </span>
                          )}
                        </div>
                        <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                          {t.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Brand Accent Palette */}
              <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <label className="font-bold text-slate-900 dark:text-white flex items-center justify-between">
                  <span>Primary Graphics Color Palette (ዋናው የግራፊክስ ቀለም)</span>
                  <span className="text-[11px] font-normal text-slate-400">
                    Buttons, badges, highlights &amp; charts
                  </span>
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {accentColors.map((color) => {
                    const isSelected = displayPreferences.accentColor === color.id;
                    return (
                      <button
                        key={color.id}
                        type="button"
                        onClick={() => updatePreference("accentColor", color.id)}
                        className={`p-3 rounded-xl border flex items-center gap-3 transition-all cursor-pointer ${
                          isSelected
                            ? "border-blue-600 bg-slate-50 dark:bg-slate-800/80 shadow-xs ring-2 ring-blue-500/20"
                            : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900"
                        }`}
                      >
                        <div
                          className={`w-6 h-6 rounded-full ${color.bgClass} flex items-center justify-center text-white shrink-0 shadow-xs`}
                        >
                          {isSelected && <Check className="w-3.5 h-3.5" />}
                        </div>
                        <div className="text-left truncate">
                          <div className="font-bold text-slate-900 dark:text-white text-xs truncate">
                            {color.name}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono">
                            {color.hex}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Card Surface Geometry */}
              <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <label className="font-bold text-slate-900 dark:text-white">
                  Card &amp; Surface Edge Geometry (የገጽታ ቅርጽ)
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { id: "modern", name: "Modern Soft (Rounded-2xl)", desc: "16px rounded borders & subtle ambient shadows" },
                    { id: "flat", name: "Crisp Flat (Rounded-lg)", desc: "8px sharp geometric corners with 0 shadow" },
                    { id: "glass", name: "Frosted Glassmorphism", desc: "Translucent frosted surfaces with backdrop blur" },
                  ].map((style) => (
                    <button
                      key={style.id}
                      type="button"
                      onClick={() => updatePreference("cardStyle", style.id as CardStyle)}
                      className={`p-3 rounded-xl border text-left cursor-pointer transition ${
                        displayPreferences.cardStyle === style.id
                          ? "border-blue-600 bg-blue-50/60 dark:bg-blue-950/40 ring-2 ring-blue-500/20"
                          : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                      }`}
                    >
                      <div className="font-bold text-slate-900 dark:text-white text-xs">
                        {style.name}
                      </div>
                      <div className="text-[10px] text-slate-500 mt-1">
                        {style.desc}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: DENSITY, SCALING & LAYOUT */}
          {activeTab === "layout" && (
            <div className="space-y-6">
              {/* Layout Density */}
              <div className="space-y-3">
                <label className="font-bold text-slate-900 dark:text-white flex items-center justify-between">
                  <span>Information Density (የይዘት ጥግግት)</span>
                  <span className="text-[11px] font-normal text-slate-400">
                    Controls paddings across tables, forms &amp; menus
                  </span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    {
                      id: "compact",
                      name: "Compact (ጥብቅ)",
                      desc: "Tighter row heights & paddings. Fits maximum rows on screen.",
                      badge: "Power Users",
                    },
                    {
                      id: "comfortable",
                      name: "Comfortable (መደበኛ)",
                      desc: "Standard balanced enterprise spacing for desktop and web.",
                      badge: "Default",
                    },
                    {
                      id: "spacious",
                      name: "Spacious (ሰፊ)",
                      desc: "Generous touch targets (44px+) for field tablets & mobile phones.",
                      badge: "Touch / Field",
                    },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => updatePreference("density", item.id as DisplayDensity)}
                      className={`p-3.5 rounded-xl border text-left cursor-pointer transition ${
                        displayPreferences.density === item.id
                          ? "border-blue-600 bg-blue-50/60 dark:bg-blue-950/40 ring-2 ring-blue-500/20"
                          : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900 dark:text-white">
                          {item.name}
                        </span>
                        <span className="text-[9px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono font-bold">
                          {item.badge}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {item.desc}
                      </p>
                    </button>
                  ))}
                </div>

                {/* Live Density Preview Box */}
                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Live Table Density Preview (የሠንጠረዥ ቅድመ ዕይታ)
                  </div>
                  <table className="min-w-full text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-700 font-semibold text-slate-500">
                        <th className="text-left">Project / Job</th>
                        <th className="text-left">Client</th>
                        <th className="text-right">Contract Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                      <tr>
                        <td>0001 - Head Office Construction</td>
                        <td>Central Enterprise</td>
                        <td className="text-right font-mono font-bold text-emerald-600">
                          14,250,000.00 ETB
                        </td>
                      </tr>
                      <tr>
                        <td>0013 - Bole Lemi Industry Park</td>
                        <td>Ministry of Industry</td>
                        <td className="text-right font-mono font-bold text-emerald-600">
                          86,400,000.00 ETB
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Interface Font Scaling */}
              <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <label className="font-bold text-slate-900 dark:text-white flex items-center justify-between">
                  <span>Interface &amp; Font Scaling (የቅርጸ-ቁምፊ እና የስርዓት ስኬል)</span>
                  <span className="font-mono text-blue-600 font-bold">
                    {displayPreferences.fontScale}%
                  </span>
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { id: "90", name: "Compact 90%", desc: "14.4px root" },
                    { id: "100", name: "Standard 100%", desc: "16px root" },
                    { id: "110", name: "Large 110%", desc: "17.6px root" },
                    { id: "120", name: "Outdoor 120%", desc: "19.2px root" },
                  ].map((scale) => (
                    <button
                      key={scale.id}
                      type="button"
                      onClick={() => updatePreference("fontScale", scale.id as FontScale)}
                      className={`p-3 rounded-xl border text-center cursor-pointer transition ${
                        displayPreferences.fontScale === scale.id
                          ? "border-blue-600 bg-blue-600 text-white font-bold shadow-xs"
                          : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      <div className="text-sm font-black">{scale.name}</div>
                      <div className="text-[10px] opacity-75 mt-0.5">{scale.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Container Fluidity */}
              <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <label className="font-bold text-slate-900 dark:text-white">
                  Container Width &amp; Monitor Adaptation (የስክሪን ስፋት አጠቃቀም)
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => updatePreference("layoutWidth", "contained")}
                    className={`p-3 rounded-xl border text-left cursor-pointer transition ${
                      displayPreferences.layoutWidth === "contained"
                        ? "border-blue-600 bg-blue-50/60 dark:bg-blue-950/40 ring-2 ring-blue-500/20"
                        : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Minimize2 className="w-4 h-4 text-blue-600" />
                      <span className="font-bold text-slate-900 dark:text-white text-xs">
                        Contained Center (max-w-7xl)
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Standard centered layout (1280px-1440px). Keeps content grouped neatly.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => updatePreference("layoutWidth", "fluid")}
                    className={`p-3 rounded-xl border text-left cursor-pointer transition ${
                      displayPreferences.layoutWidth === "fluid"
                        ? "border-blue-600 bg-blue-50/60 dark:bg-blue-950/40 ring-2 ring-blue-500/20"
                        : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Maximize2 className="w-4 h-4 text-purple-600" />
                      <span className="font-bold text-slate-900 dark:text-white text-xs">
                        Fluid Expansive (98% Width)
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Full-width layout utilizing 98% of your screen. Recommended for 2K/4K monitors.
                    </p>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: DEVICE TELEMETRY & PERSISTENCE */}
          {activeTab === "device" && (
            <div className="space-y-6">
              {/* Detected Device Card */}
              <div className="p-4 rounded-xl bg-gradient-to-r from-blue-50 via-indigo-50 to-purple-50 dark:from-blue-950/40 dark:via-indigo-950/30 dark:to-purple-950/30 border border-blue-200 dark:border-blue-800/50 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-blue-900 dark:text-blue-300 font-bold">
                    {deviceTelemetry.type === "mobile" ? (
                      <Smartphone className="w-5 h-5 text-blue-600" />
                    ) : deviceTelemetry.type === "tablet" ? (
                      <Tablet className="w-5 h-5 text-blue-600" />
                    ) : (
                      <Monitor className="w-5 h-5 text-blue-600" />
                    )}
                    <span>Active Device Profile: {deviceTelemetry.deviceLabel}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-200 dark:bg-blue-900 text-blue-950 dark:text-blue-200 font-mono uppercase">
                    {deviceTelemetry.type}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                  <div className="p-2.5 rounded-lg bg-white/80 dark:bg-slate-900/80 border border-blue-100 dark:border-blue-900/40">
                    <span className="text-slate-400 block text-[9px] uppercase font-bold">
                      Viewport Resolution
                    </span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {deviceTelemetry.width} × {deviceTelemetry.height} px
                    </span>
                  </div>

                  <div className="p-2.5 rounded-lg bg-white/80 dark:bg-slate-900/80 border border-blue-100 dark:border-blue-900/40">
                    <span className="text-slate-400 block text-[9px] uppercase font-bold">
                      Pixel Ratio (DPR)
                    </span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {deviceTelemetry.pixelRatio}x Retina
                    </span>
                  </div>

                  <div className="p-2.5 rounded-lg bg-white/80 dark:bg-slate-900/80 border border-blue-100 dark:border-blue-900/40">
                    <span className="text-slate-400 block text-[9px] uppercase font-bold">
                      Orientation
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-white capitalize">
                      {deviceTelemetry.orientation}
                    </span>
                  </div>

                  <div className="p-2.5 rounded-lg bg-white/80 dark:bg-slate-900/80 border border-blue-100 dark:border-blue-900/40">
                    <span className="text-slate-400 block text-[9px] uppercase font-bold">
                      Touch Input
                    </span>
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      {deviceTelemetry.touch ? "Touchscreen Active" : "Mouse / Keyboard"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Device Name & Persistent Save Block */}
              <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-4">
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                    Save Display Settings to This Device
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Your chosen theme, color palette, density, and scale will be persistently stored on this hardware device.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-3">
                  <div className="w-full sm:flex-1">
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Device Alias / Nickname
                    </label>
                    <input
                      type="text"
                      value={deviceName}
                      onChange={(e) => setDeviceName(e.target.value)}
                      placeholder="e.g. Office PC, Site Foreman iPad, Home Laptop..."
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleSave}
                    className="w-full sm:w-auto self-end px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs transition"
                  >
                    <Save className="w-4 h-4" />
                    <span>Save to This Device</span>
                  </button>
                </div>

                {displayPreferences.lastSavedAt && (
                  <div className="text-[11px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 pt-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>
                      Saved for <strong>{displayPreferences.savedDeviceName}</strong> on{" "}
                      {new Date(displayPreferences.lastSavedAt).toLocaleString()}
                    </span>
                  </div>
                )}
              </div>

              {/* Import / Export & Reset Actions */}
              <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleExport}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold flex items-center gap-1.5 transition"
                  >
                    <Download className="w-3.5 h-3.5 text-blue-500" />
                    <span>Copy Config JSON</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleImport}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold flex items-center gap-1.5 transition"
                  >
                    <Upload className="w-3.5 h-3.5 text-purple-500" />
                    <span>Import Config JSON</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleReset}
                  className="px-3 py-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-bold flex items-center gap-1.5 transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset to Factory Defaults</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Toast Feedback */}
        {toastMessage && (
          <div className="mx-6 mb-3 p-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center justify-between animate-in fade-in slide-in-from-bottom-2">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              {toastMessage}
            </span>
            <button onClick={() => setToastMessage(null)} className="p-0.5 hover:opacity-75">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Footer Bar */}
        <div className="flex items-center justify-between px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 shrink-0">
          <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
            <span>AGA Construction ERP • Adaptive Multi-Device Engine</span>
          </div>
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition"
            >
              Apply &amp; Done
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save for This Device</span>
            </button>
          )}
        </div>
    </div>
  );
}

"use client";

import React from "react";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { CompanyLogo } from "./CompanyLogo";
import { useCompanySettings } from "./useCompanySettings";

export interface LetterheadSettings {
  companyNameEn?: string;
  companyNameAm?: string;
  grade?: string;
  tinNumber?: string;
  vatNumber?: string;
  phone?: string;
  fax?: string;
  poBox?: string;
  email?: string;
  address?: string;
  mottoEn?: string;
  mottoAm?: string;
  showIsoBadges?: boolean;
  showAmharicHeader?: boolean;
  showFooterSwoosh?: boolean;
  showWatermark?: boolean;
  watermarkText?: string;
  headerAccentColor?: string;
  hrSignatoryName?: string;
  hrSignatoryTitle?: string;
  // Graphic & Uploaded Assets
  letterheadStyle?: "GRAPHIC_BANNER" | "FULL_STATIONERY" | "DIGITAL_VECTOR" | string;
  logoUrl?: string | null;
  headerImageUrl?: string | null;
  footerImageUrl?: string | null;
  fullLetterheadUrl?: string | null;
}

export interface CompanyLetterheadProps {
  referenceNo?: string;
  dateStr?: string;
  dateEt?: string;
  children: React.ReactNode;
  settings?: LetterheadSettings;
  className?: string;
  singlePagePrint?: boolean;
}

export function CompanyLetterhead({
  referenceNo,
  dateStr,
  dateEt,
  children,
  settings: propSettings = {},
  className = "",
  singlePagePrint = false,
}: CompanyLetterheadProps) {
  const dynamicSettings = useCompanySettings(propSettings);
  const settings = { ...dynamicSettings, ...propSettings };
  const effectiveRefNo = referenceNo || `${settings.refPrefix || "TNT/HR/"}_____/2026`;

  const companyNameEn = settings.companyNameEn;
  const companyNameAm = settings.companyNameAm;
  const phone = settings.phone;
  const fax = settings.fax;
  const poBox = settings.poBox;
  const email = settings.email;
  const mottoEn = settings.mottoEn;
  const showIsoBadges = settings.showIsoBadges !== false;
  const showAmharicHeader = settings.showAmharicHeader !== false;
  const showFooterSwoosh = settings.showFooterSwoosh !== false;
  const showWatermark = !!settings.showWatermark;
  const watermarkText = settings.watermarkText || "OFFICIAL";
  const headerAccentColor = settings.headerAccentColor || "#2563eb";

  // Assets & Style
  const letterheadStyle = settings.letterheadStyle || "GRAPHIC_BANNER";
  const headerImageUrl = settings.headerImageUrl || "/images/company/aga-header-1794221964807.png?t=1794221964816";
  const rawFooterUrl = settings.footerImageUrl || "";
  const isDefaultOrLegacyFooter =
    !rawFooterUrl ||
    rawFooterUrl.includes("aga-footer");
  const fullLetterheadUrl =
    settings.fullLetterheadUrl || "/images/company/aga-full-1794221674442.png?t=1794221964816";

  const formattedDate = dateStr || formatDeterministicDate(new Date());
  const singleCls = singlePagePrint ? "company-letterhead-single" : "";

  // Reference & Date Block (Right Aligned per Official Ethiopian Letter Standard)
  const ReferenceAndDateBlock = (
    <div className="flex justify-end mb-5 text-xs sm:text-sm print:mb-2 print:text-xs">
      <div className="space-y-1 print:space-y-0.5 text-right font-medium min-w-[240px]">
        <div className="flex items-center justify-end gap-2">
          <span className="font-bold text-blue-900">ቁጥር/Ref. No.:</span>
          <span className="font-mono font-bold text-gray-900 border-b border-gray-400 min-w-[130px] inline-block text-left pl-1">
            {effectiveRefNo}
          </span>
        </div>
        <div className="flex items-center justify-end gap-2">
          <span className="font-bold text-blue-900">ቀን/Date:</span>
          <span className="font-mono text-gray-900 border-b border-gray-400 min-w-[130px] inline-block text-left pl-1">
            {dateEt ? `${dateEt} (${formattedDate})` : formattedDate}
          </span>
        </div>
      </div>
    </div>
  );

  // Full-Width A4 Vector/HTML Official Company Footer (crisp 100% print width, no crop ticks or blur)
  const OfficialSwooshFooter = showFooterSwoosh ? (
    <div
      className="company-letterhead-footer relative w-full overflow-hidden select-none mt-auto pt-3 print:pt-2"
      style={{
        WebkitPrintColorAdjust: "exact",
        printColorAdjust: "exact",
      }}
    >
      <div className="relative w-full min-h-[96px] print:min-h-[88px] flex items-end">
        {/* Background Wave Swoosh SVG (Red upper ribbon + Cyan-to-Royal-Blue bottom body) */}
        <svg
          viewBox="0 0 1000 130"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <defs>
            <linearGradient id="tntFooterRed" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#f43f5e" />
              <stop offset="55%" stopColor="#ef4444" />
              <stop offset="100%" stopColor="#dc2626" />
            </linearGradient>
            <linearGradient id="tntFooterBlue" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="45%" stopColor="#2563eb" />
              <stop offset="100%" stopColor="#1e3a8a" />
            </linearGradient>
          </defs>
          {/* Red upper swoosh */}
          <path
            d="M 0 38 Q 210 88 535 28 T 1000 2 L 1000 130 L 0 130 Z"
            fill="url(#tntFooterRed)"
          />
          {/* Blue main lower wave sweeping diagonally from bottom-left (~26%) to top-right */}
          <path
            d="M 0 130 L 245 130 C 420 96, 610 18, 760 2 L 1000 2 L 1000 130 Z"
            fill="url(#tntFooterBlue)"
          />
        </svg>

        {/* Crisp Vector & Typographic Overlay */}
        <div className="relative z-10 w-full px-4 sm:px-6 pt-6 pb-2.5 print:px-5 print:pt-5 print:pb-2 flex items-end justify-between gap-3 text-white">
          {/* Left + Center: Motto & Contact Details */}
          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 pr-2">
              <span className="text-[12px] sm:text-[13px] print:text-[11px] font-black tracking-wide text-white drop-shadow-xs">
                {mottoEn || "Striving for Building The Future"}
              </span>
              {settings.mottoAm && (
                <span className="text-[11px] sm:text-xs print:text-[10px] font-bold font-serif text-white/95 drop-shadow-xs">
                  {settings.mottoAm}
                </span>
              )}
            </div>

            <div className="text-[9.5px] sm:text-[10.5px] print:text-[9px] font-semibold text-white/95 leading-snug space-y-0.5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
                {phone && (
                  <span>
                    <strong className="opacity-90">Tel:</strong> {phone}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
                {fax && (
                  <span>
                    <strong className="opacity-90">Fax:</strong> {fax}
                  </span>
                )}
                {poBox && (
                  <span>
                    <strong className="opacity-90">P.O.Box:</strong> {poBox}
                  </span>
                )}
                {email && (
                  <span>
                    <strong className="opacity-90">Email:</strong> {email}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Right: ISO 9001:2015 Seal & Certified Scopes */}
          <div className="shrink-0 flex items-center gap-2.5 pl-2">
            {/* DQS / ISO 9001:2015 Emblem */}
            <svg
              viewBox="0 0 80 80"
              className="w-14 h-14 print:w-12 print:h-12 shrink-0 drop-shadow-sm"
              aria-label="ISO 9001:2015 Certified Seal"
            >
              <circle cx="40" cy="40" r="36" fill="#ffffff" stroke="#0f172a" strokeWidth="2.5" />
              <circle cx="40" cy="40" r="30" fill="#f8fafc" stroke="#1e3a8a" strokeWidth="1.5" />
              <path d="M 8 34 H 72 M 8 46 H 72" stroke="#94a3b8" strokeWidth="1" />
              <rect x="14" y="25" width="52" height="30" rx="4" fill="#1e3a8a" />
              <text
                x="40"
                y="45"
                textAnchor="middle"
                fill="#ffffff"
                fontSize="16"
                fontWeight="900"
                fontFamily="sans-serif"
                letterSpacing="1"
              >
                ISO
              </text>
              <text
                x="40"
                y="18"
                textAnchor="middle"
                fill="#0f172a"
                fontSize="6.5"
                fontWeight="800"
                fontFamily="sans-serif"
              >
                QUALITY MGMT
              </text>
              <text
                x="40"
                y="67"
                textAnchor="middle"
                fill="#1e3a8a"
                fontSize="7.5"
                fontWeight="900"
                fontFamily="sans-serif"
              >
                9001:2015
              </text>
            </svg>

            <div className="text-[8.5px] sm:text-[9px] print:text-[8px] leading-tight text-white">
              <div className="font-black tracking-wide uppercase">ISO 9001:2015 Certified</div>
              <div className="font-serif text-[8.5px] opacity-95 border-b border-white/40 pb-0.5 mb-0.5">
                የአይ.ኤስ.ኦ 9001:2015 ተገልጋይ ተኮር ጥራት
              </div>
              <div className="space-y-0 font-medium opacity-95">
                <div>★ Building &amp; Structural Works</div>
                <div>★ Road &amp; Highway Infrastructure</div>
                <div>★ Waste Water Treatment Plant</div>
                <div>★ Other Civil Construction</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  ) : null;

  // MODE 1: Full Stationery Background
  if (letterheadStyle === "FULL_STATIONERY") {
    return (
      <div
        className={`company-letterhead-sheet ${singleCls} relative bg-white text-gray-900 shadow-xl rounded-lg border border-gray-200 overflow-hidden font-sans print:shadow-none print:border-none print:m-0 print:rounded-none ${className}`}
        style={{
          width: "100%",
          maxWidth: "850px",
          minHeight: "1100px",
          boxSizing: "border-box",
          backgroundImage: `url(${fullLetterheadUrl})`,
          backgroundSize: "100% 100%",
          backgroundRepeat: "no-repeat",
        }}
      >
        {showWatermark && (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-[0.04] z-0 select-none">
            <span className="text-9xl font-black rotate-[-35deg] tracking-widest text-gray-900 uppercase">
              {watermarkText}
            </span>
          </div>
        )}
        <div className="company-letterhead-inner relative z-10 flex flex-col justify-between min-h-[1100px] pt-32 pb-32 px-8 sm:px-12 print:pt-24 print:pb-20 print:px-7">
          <div>{ReferenceAndDateBlock}</div>
          <div className="flex-1 my-4 print:my-1 text-gray-800 leading-relaxed text-sm sm:text-base print:text-[13px] print:leading-snug">
            {children}
          </div>
          <div className="h-4 print:h-1" />
        </div>
      </div>
    );
  }

  // MODE 2: Official Graphic Banner (Header & Footer Image - Default & Recommended)
  if (letterheadStyle === "GRAPHIC_BANNER") {
    return (
      <div
        className={`company-letterhead-sheet ${singleCls} relative bg-white text-gray-900 shadow-xl rounded-lg border border-gray-200 overflow-hidden font-sans print:shadow-none print:border-none print:m-0 print:rounded-none ${className}`}
        style={{
          width: "100%",
          maxWidth: "850px",
          minHeight: "1100px",
          boxSizing: "border-box",
        }}
      >
        {showWatermark && (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-[0.04] z-0 select-none">
            <span className="text-9xl font-black rotate-[-35deg] tracking-widest text-gray-900 uppercase">
              {watermarkText}
            </span>
          </div>
        )}

        <div className="company-letterhead-inner relative z-10 flex flex-col justify-between min-h-[1100px] p-6 sm:p-10 print:p-3">
          {/* Top Authentic Graphic Header Banner */}
          <div>
            <div className="w-full mb-3 print:mb-1.5 overflow-hidden rounded-t">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={headerImageUrl}
                alt={`${companyNameEn} Official Letterhead Header`}
                className="company-letterhead-banner w-full h-auto object-contain block select-none pointer-events-none"
                style={{ maxHeight: "155px" }}
              />
            </div>
            {ReferenceAndDateBlock}
          </div>

          {/* Letter Body Content */}
          <div className="flex-1 my-4 print:my-1 text-gray-800 leading-relaxed text-sm sm:text-base print:text-[13px] print:leading-snug">
            {children}
          </div>

          {/* Bottom Official A4 Footer Banner */}
          {showFooterSwoosh && (
            isDefaultOrLegacyFooter ? (
              OfficialSwooshFooter
            ) : (
              <div className="company-letterhead-footer mt-auto pt-3 print:pt-2 w-full overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={rawFooterUrl}
                  alt={`${companyNameEn} Official Letterhead Footer`}
                  className="w-full h-auto object-cover block select-none pointer-events-none"
                  style={{ maxHeight: "120px" }}
                />
              </div>
            )
          )}
        </div>
      </div>
    );
  }

  // MODE 3: Digital Vector & SVG Styled (Customizable CSS & Accent colors)
  return (
    <div
      className={`company-letterhead-sheet ${singleCls} relative bg-white text-gray-900 shadow-xl rounded-lg border border-gray-200 overflow-hidden font-sans print:shadow-none print:border-none print:m-0 print:rounded-none ${className}`}
      style={{
        width: "100%",
        maxWidth: "850px",
        minHeight: "1100px",
        boxSizing: "border-box",
      }}
    >
      {showWatermark && (
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-[0.04] z-0 select-none">
          <span className="text-9xl font-black rotate-[-35deg] tracking-widest text-gray-900 uppercase">
            {watermarkText}
          </span>
        </div>
      )}

      <div className="company-letterhead-inner relative z-10 flex flex-col justify-between min-h-[1100px] p-8 sm:p-12 print:p-4">
        <div>
          <div className="flex items-center justify-between gap-4 pb-2">
            {/* Left: Corporate Official Emblem */}
            <div className="shrink-0 flex items-center">
              <CompanyLogo size={88} src={settings.logoUrl || undefined} className="shadow-sm" />
            </div>

            {/* Center: Corporate Names in Amharic & English */}
            <div className="flex-1 text-center px-2">
              {showAmharicHeader && (
                <h1 className="text-xl sm:text-2xl font-bold tracking-normal text-blue-700 font-serif leading-tight">
                  {companyNameAm}
                </h1>
              )}
              <h2 className="text-xl sm:text-2xl font-black tracking-wider text-blue-800 uppercase mt-0.5">
                {companyNameEn}
              </h2>
            </div>

            {/* Right: IQNet / ISO 9001:2015 Emblem SVG */}
            {showIsoBadges ? (
              <div className="shrink-0 flex items-center">
                <svg
                  className="w-18 h-18 sm:w-22 sm:h-22"
                  viewBox="0 0 100 100"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <circle
                    cx="50"
                    cy="50"
                    r="46"
                    stroke="#1E40AF"
                    strokeWidth="3"
                    strokeDasharray="4 2"
                    fill="#F8FAFC"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    stroke="#0F172A"
                    strokeWidth="2"
                    fill="#ffffff"
                  />
                  <text
                    x="50"
                    y="22"
                    textAnchor="middle"
                    fill="#0F172A"
                    fontSize="7"
                    fontWeight="bold"
                    letterSpacing="1"
                  >
                    CERTIFIED
                  </text>
                  <rect
                    x="20"
                    y="32"
                    width="60"
                    height="26"
                    rx="4"
                    fill="#1E40AF"
                  />
                  <text
                    x="50"
                    y="49"
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="13"
                    fontWeight="900"
                    letterSpacing="1"
                  >
                    IQNet
                  </text>
                  <text
                    x="50"
                    y="72"
                    textAnchor="middle"
                    fill="#0F172A"
                    fontSize="6.5"
                    fontWeight="bold"
                  >
                    MANAGEMENT SYSTEM
                  </text>
                  <circle cx="50" cy="82" r="3" fill="#DC2626" />
                </svg>
              </div>
            ) : (
              <div className="w-20" />
            )}
          </div>

          {/* Red Accent Horizontal Divider Bar */}
          <div
            className="w-full h-1.5 rounded-full mb-6 print:mb-2"
            style={{ backgroundColor: headerAccentColor }}
          />

          {ReferenceAndDateBlock}
        </div>

        {/* Letter Body Content */}
        <div className="flex-1 my-4 print:my-1 text-gray-800 leading-relaxed text-sm sm:text-base print:text-[13px] print:leading-snug">
          {children}
        </div>

        {/* Bottom Vector / CSS Footer */}
        <div className="mt-auto pt-4 print:pt-2 w-full">
          {showFooterSwoosh ? (
            OfficialSwooshFooter
          ) : (
            <div className="border-t border-gray-300 pt-3 text-center text-xs text-gray-500">
              <p className="font-semibold text-gray-800">{companyNameEn}</p>
              <p>
                {phone} • Fax: {fax} • P.O. Box: {poBox} • {email}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

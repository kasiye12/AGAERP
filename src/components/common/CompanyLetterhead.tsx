"use client";

import React from "react";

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
}

export interface CompanyLetterheadProps {
  referenceNo?: string;
  dateStr?: string;
  dateEt?: string;
  children: React.ReactNode;
  settings?: LetterheadSettings;
  className?: string;
}

export function CompanyLetterhead({
  referenceNo = "TNT/HR/_____/2018",
  dateStr,
  dateEt,
  children,
  settings = {},
  className = "",
}: CompanyLetterheadProps) {
  const companyNameEn = settings.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const companyNameAm =
    settings.companyNameAm || "ቲኤንቲ ኮንስትራክሽንና ንግድ ሥራዎች";
  const phone =
    settings.phone ||
    "+251 11-663-12-60 / +251 11-662-00-86 / +251 11-639-13-69";
  const fax = settings.fax || "0116-63-12-63";
  const poBox = settings.poBox || "190038";
  const email =
    settings.email || "tntconstruction22@yahoo.com / info@tntconstruction.et";
  const mottoEn = settings.mottoEn || "Striving for Building The Future";
  const showIsoBadges = settings.showIsoBadges !== false;
  const showAmharicHeader = settings.showAmharicHeader !== false;
  const showFooterSwoosh = settings.showFooterSwoosh !== false;
  const showWatermark = !!settings.showWatermark;
  const watermarkText = settings.watermarkText || "OFFICIAL";
  const headerAccentColor = settings.headerAccentColor || "#dc2626";

  const formattedDate =
    dateStr ||
    new Date().toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  return (
    <div
      className={`relative bg-white text-gray-900 shadow-xl rounded-lg border border-gray-200 overflow-hidden font-sans print:shadow-none print:border-none print:m-0 print:rounded-none ${className}`}
      style={{
        width: "100%",
        maxWidth: "850px",
        minHeight: "1100px",
        boxSizing: "border-box",
      }}
    >
      {/* Optional Watermark */}
      {showWatermark && (
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-[0.04] z-0 select-none">
          <span className="text-9xl font-black rotate-[-35deg] tracking-widest text-gray-900 uppercase">
            {watermarkText}
          </span>
        </div>
      )}

      {/* Main Container */}
      <div className="relative z-10 flex flex-col justify-between min-h-[1100px] p-8 sm:p-12 print:p-8">
        {/* ======================================================== */}
        {/* HEADER SECTION (EXACT TNT CONSTRUCTION & TRADING STYLE) */}
        {/* ======================================================== */}
        <div>
          <div className="flex items-center justify-between gap-4 pb-2">
            {/* Left: TNT Official Emblem SVG */}
            <div className="shrink-0 flex items-center">
              <svg
                className="w-20 h-20 sm:w-24 sm:h-24"
                viewBox="0 0 120 120"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                {/* Outer Blue Circle */}
                <circle
                  cx="60"
                  cy="60"
                  r="56"
                  stroke="#1E40AF"
                  strokeWidth="4"
                  fill="#ffffff"
                />
                {/* Inner Red Fill Circle */}
                <circle cx="60" cy="60" r="48" fill="#DC2626" />
                {/* Upper White Arc */}
                <path
                  d="M18 52 C32 30, 88 30, 102 52"
                  stroke="#ffffff"
                  strokeWidth="5"
                  strokeLinecap="round"
                  fill="none"
                />
                {/* Bridge Deck Horizon */}
                <rect x="20" y="55" width="80" height="7" rx="2" fill="#ffffff" />
                {/* Bridge Pillars */}
                <rect x="30" y="62" width="6" height="30" rx="1" fill="#ffffff" />
                <rect x="44" y="62" width="6" height="30" rx="1" fill="#ffffff" />
                <rect x="57" y="62" width="6" height="30" rx="1" fill="#ffffff" />
                <rect x="70" y="62" width="6" height="30" rx="1" fill="#ffffff" />
                <rect x="84" y="62" width="6" height="30" rx="1" fill="#ffffff" />
                {/* Bottom Baseline */}
                <line
                  x1="22"
                  y1="92"
                  x2="98"
                  y2="92"
                  stroke="#ffffff"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
              </svg>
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
                  {/* Top curved text label */}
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
                  {/* IQNet center logo representation */}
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
                  {/* Subtext */}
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
            className="w-full h-1.5 rounded-full mb-6"
            style={{ backgroundColor: headerAccentColor }}
          />

          {/* Reference Number & Date Row (Right Aligned per Letter Style) */}
          <div className="flex justify-end mb-8 text-xs sm:text-sm">
            <div className="space-y-1.5 text-right font-medium min-w-[240px]">
              <div className="flex items-center justify-end gap-2">
                <span className="font-bold text-blue-900">ቁጥር/Ref. No.:</span>
                <span className="font-mono font-bold text-gray-900 border-b border-gray-400 min-w-[130px] inline-block text-left pl-1">
                  {referenceNo}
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
        </div>

        {/* ======================================================== */}
        {/* LETTER BODY CONTENT                                      */}
        {/* ======================================================== */}
        <div className="flex-1 my-4 text-gray-800 leading-relaxed text-sm sm:text-base">
          {children}
        </div>

        {/* ======================================================== */}
        {/* FOOTER SECTION (EXACT TNT SWOOSH & CERTIFICATION BADGES) */}
        {/* ======================================================== */}
        <div className="mt-12 pt-4">
          {showFooterSwoosh ? (
            <div className="relative rounded-2xl overflow-hidden bg-gradient-to-r from-red-600 via-blue-800 to-blue-900 text-white shadow-md p-4 print:bg-blue-900 print:text-white">
              {/* Top Banner Row */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pb-3 border-b border-white/20">
                {/* Motto */}
                <div className="flex items-center gap-2">
                  <span className="text-xs sm:text-sm font-black tracking-wide uppercase italic drop-shadow-sm">
                    {mottoEn}
                  </span>
                </div>

                {/* ISO Badges & Scopes */}
                <div className="flex items-center gap-4 text-[10px] sm:text-xs">
                  <div className="bg-white/10 px-2.5 py-1 rounded backdrop-blur-sm border border-white/20 text-center font-mono font-bold">
                    ISO 9001:2015 CERTIFIED
                  </div>
                  <div className="hidden md:flex flex-wrap gap-x-2 text-[10px] text-white/90">
                    <span>★ Building</span>
                    <span>★ Road</span>
                    <span>★ Waste Water Treatment Plant</span>
                    <span>★ Other Civil Construction</span>
                  </div>
                </div>
              </div>

              {/* Bottom Contacts Row */}
              <div className="pt-2 flex flex-wrap items-center justify-between gap-y-1 gap-x-4 text-[10px] sm:text-[11px] text-white/90 font-medium">
                <div>
                  <span className="font-bold mr-1">Tel:</span>
                  <span>{phone}</span>
                </div>
                <div>
                  <span className="font-bold mr-1">Fax:</span>
                  <span>{fax}</span>
                </div>
                <div>
                  <span className="font-bold mr-1">P.O.Box:</span>
                  <span>{poBox}</span>
                </div>
                <div>
                  <span className="font-bold mr-1">Email:</span>
                  <span>{email}</span>
                </div>
              </div>
            </div>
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

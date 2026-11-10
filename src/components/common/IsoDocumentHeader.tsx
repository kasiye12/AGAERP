"use client";

import React from "react";
import { CompanyLogo } from "./CompanyLogo";
import { useCompanySettings } from "./useCompanySettings";

export interface IsoDocumentHeaderProps {
  documentNo: string;
  issueNo?: string | number;
  pageNo?: string;
  standard?: string;
  department?: string;
  titleAmharic: string;
  titleEnglish: string;
  subTitle?: string;
  logoSize?: number;
  className?: string;
  companyNameEn?: string;
  companyNameAm?: string;
  mottoEn?: string;
  mottoAm?: string;
}

export function IsoDocumentHeader({
  documentNo,
  issueNo = "1",
  pageNo = "Page 1 of 1",
  standard = "PPPA & ISO 9001:2015",
  department = "Equipment & Logistics Dept.",
  titleAmharic,
  titleEnglish,
  subTitle,
  logoSize = 52,
  className = "",
  companyNameEn: propNameEn,
  companyNameAm: propNameAm,
  mottoEn: propMottoEn,
  mottoAm: propMottoAm,
}: IsoDocumentHeaderProps) {
  const settings = useCompanySettings();
  const companyNameEn = propNameEn && propNameEn !== "GENERAL CONTRACTOR & ENGINEERING ENTERPRISE"
    ? propNameEn
    : settings.companyNameEn;
  const companyNameAm = propNameAm && propNameAm !== "ጠቅላይ ተቋራጭና ኢንጂነሪንግ ኢንተርፕራይዝ"
    ? propNameAm
    : settings.companyNameAm;
  const mottoEn = propMottoEn || settings.mottoEn;
  const mottoAm = propMottoAm || settings.mottoAm;
  return (
    <div
      className={`border-2 border-black flex flex-col sm:flex-row divide-y-2 sm:divide-y-0 sm:divide-x-2 divide-black bg-white text-black ${className}`}
    >
      {/* Column 1: Logo & Company Emblem */}
      <div className="p-3 w-full sm:w-44 flex flex-col items-center justify-center text-center bg-slate-50 shrink-0">
        <CompanyLogo size={logoSize} className="mb-1.5 shadow-sm" />
        <div className="font-black text-[11px] tracking-wider text-slate-950 leading-tight">
          {companyNameEn}
        </div>
        <div className="text-[8px] text-amber-700 font-bold leading-tight">
          {mottoAm}
        </div>
        <div className="text-[9px] text-slate-600 font-medium mt-0.5">
          {department}
        </div>
      </div>

      {/* Column 2: Bilingual Corporate Header */}
      <div className="flex-1 p-3 text-center flex flex-col justify-center">
        <div className="text-lg sm:text-xl font-bold font-serif text-black leading-snug">
          {titleAmharic}
        </div>
        <div className="text-xs sm:text-sm font-black text-black tracking-wide uppercase">
          {companyNameEn} • {companyNameAm}
        </div>
        <div className="text-sm sm:text-base font-extrabold uppercase tracking-wider text-blue-950 mt-1 border-t border-b border-black/30 py-0.5">
          {titleEnglish}
        </div>
        {subTitle && (
          <div className="text-[10px] font-semibold text-slate-700 mt-0.5">
            {subTitle}
          </div>
        )}
      </div>

      {/* Column 3: Document Reference Block */}
      <div className="w-full sm:w-56 flex flex-col justify-between text-xs divide-y divide-black/60 shrink-0">
        <div className="p-2">
          <span className="text-[10px] text-slate-600 font-bold uppercase block">Document №:</span>
          <span className="font-mono font-extrabold text-sm text-black">{documentNo}</span>
        </div>
        <div className="p-2 flex justify-between bg-slate-50">
          <div>
            <span className="text-[10px] text-slate-600 font-bold uppercase block">Issue №:</span>
            <span className="font-mono font-bold text-xs text-black">{issueNo}</span>
          </div>
          <div>
            <span className="text-[10px] text-slate-600 font-bold uppercase block">Page №:</span>
            <span className="font-mono font-bold text-xs text-black">{pageNo}</span>
          </div>
        </div>
        <div className="p-2">
          <span className="text-[10px] text-slate-600 font-bold uppercase block">Standard:</span>
          <span className="font-bold text-xs text-blue-900 uppercase">{standard}</span>
        </div>
      </div>
    </div>
  );
}

"use client";

import React from "react";
import { CompanyLogo } from "./CompanyLogo";

export interface IsoDocumentFooterProps {
  formRef: string;
  systemName?: string;
  clause?: string;
  showLogo?: boolean;
  className?: string;
}

export function IsoDocumentFooter({
  formRef,
  systemName = "TNT Construction & Trading • Enterprise Resource Planning Information System (TNT-ERP)",
  clause = "ISO 9001:2015 Quality Management System • PPPA Property Directive",
  showLogo = true,
  className = "",
}: IsoDocumentFooterProps) {
  return (
    <div
      className={`border-t-2 border-black pt-3 text-[10px] text-slate-600 flex flex-col sm:flex-row justify-between items-center gap-2 ${className}`}
    >
      <div className="flex items-center gap-2">
        {showLogo && <CompanyLogo size={20} className="rounded-full shadow-xs" />}
        <span>{systemName}</span>
      </div>
      <div className="font-mono text-[9px] text-slate-700">
        Form Ref: {formRef} • {clause}
      </div>
    </div>
  );
}

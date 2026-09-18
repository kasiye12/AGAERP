"use client";

import { Printer } from "lucide-react";

export function PrintButton({ label = "Print Document", className = "" }: { label?: string; className?: string }) {
  return (
    <button
      onClick={() => window.print()}
      className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm shadow-sm transition-colors print:hidden ${className}`}
    >
      <Printer className="w-4 h-4" />
      {label}
    </button>
  );
}

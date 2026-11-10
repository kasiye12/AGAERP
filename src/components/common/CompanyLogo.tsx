"use client";

import React, { useState, useEffect } from "react";
import { dispatchCompanySettingsUpdate } from "./useCompanySettings";

export interface CompanyLogoProps {
  size?: "xs" | "sm" | "md" | "lg" | "xl" | "2xl" | number;
  className?: string;
  alt?: string;
  variant?: "circular" | "rounded" | "plain";
  showRing?: boolean;
  src?: string;
}

const SIZE_MAP = {
  xs: 24,
  sm: 32,
  md: 44,
  lg: 52,
  xl: 64,
  "2xl": 80,
};

let cachedLogoUrl: string | null = null;
let hasInitiatedFetch = false;

export function dispatchCompanyLogoUpdate(newLogoUrl: string) {
  cachedLogoUrl = newLogoUrl;
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem("aga_company_logo", newLogoUrl);
    } catch {
      // LocalStorage access fallback
    }
    window.dispatchEvent(new CustomEvent("company-logo-updated", { detail: { logoUrl: newLogoUrl } }));
    dispatchCompanySettingsUpdate({ logoUrl: newLogoUrl });
  }
}

export function CompanyLogo({
  size = "md",
  className = "",
  alt = "AGA Construction ERP",
  variant = "circular",
  showRing = false,
  src,
}: CompanyLogoProps) {
  const [currentSrc, setCurrentSrc] = useState<string>(() => {
    if (src) return src;
    if (cachedLogoUrl) return cachedLogoUrl;
    if (typeof window !== "undefined") {
      try {
        const stored = localStorage.getItem("aga_company_logo");
        if (stored) return stored;
      } catch {
        // ignore
      }
    }
    return "/images/company/aga-logo.png";
  });

  const [hasError, setHasError] = useState(false);
  const [fallbackAttempted, setFallbackAttempted] = useState(false);
  const pixelSize = typeof size === "number" ? size : SIZE_MAP[size] || 48;

  // Sync prop changes
  useEffect(() => {
    if (src) {
      setCurrentSrc(src);
      setHasError(false);
      setFallbackAttempted(false);
    }
  }, [src]);

  // Listen for admin logo updates across the app
  useEffect(() => {
    function handleUpdate(e: Event) {
      const customEvent = e as CustomEvent<{ logoUrl: string }>;
      const updatedUrl = customEvent.detail?.logoUrl;
      if (updatedUrl) {
        setCurrentSrc(updatedUrl);
        setHasError(false);
        setFallbackAttempted(false);
      }
    }

    if (typeof window !== "undefined") {
      window.addEventListener("company-logo-updated", handleUpdate);
      return () => {
        window.removeEventListener("company-logo-updated", handleUpdate);
      };
    }
  }, []);

  // Fetch initial logo once on app load
  useEffect(() => {
    if (src) return;

    if (!hasInitiatedFetch && typeof window !== "undefined") {
      hasInitiatedFetch = true;
      fetch("/api/company/logo")
        .then((res) => res.json())
        .then((data) => {
          if (data?.logoUrl) {
            cachedLogoUrl = data.logoUrl;
            try {
              localStorage.setItem("aga_company_logo", data.logoUrl);
            } catch {}
            setCurrentSrc(data.logoUrl);
          }
        })
        .catch(() => {
          // Keep current fallback
        });
    }
  }, [src]);

  const ringStyle = showRing
    ? "ring-2 ring-blue-900/20 dark:ring-blue-400/30 shadow-xs"
    : "";

  const variantStyle =
    variant === "circular"
      ? "rounded-full"
      : variant === "rounded"
      ? "rounded-xl"
      : "";

  function handleError() {
    if (!fallbackAttempted && currentSrc !== "/images/company/aga-logo.png") {
      setFallbackAttempted(true);
      setCurrentSrc("/images/company/aga-logo.png");
    } else {
      setHasError(true);
    }
  }

  if (hasError) {
    return (
      <div
        className={`bg-slate-900 text-amber-400 font-black flex flex-col items-center justify-center shadow-inner select-none print:bg-white print:text-slate-950 print:border print:border-black ${variantStyle} ${ringStyle} ${className}`}
        style={{ width: pixelSize, height: pixelSize, fontSize: Math.max(9, pixelSize * 0.32) }}
        title={alt}
      >
        <span className="leading-tight font-black tracking-wider text-amber-400">AGA</span>
        {pixelSize >= 48 && (
          <span className="text-[8px] uppercase tracking-tighter opacity-90 font-bold text-white">ERP</span>
        )}
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={currentSrc}
      alt={alt}
      width={pixelSize}
      height={pixelSize}
      onError={handleError}
      className={`object-contain bg-white shrink-0 select-none print:bg-transparent print:object-contain ${variantStyle} ${ringStyle} ${className}`}
      style={{
        width: `${pixelSize}px`,
        height: `${pixelSize}px`,
        maxWidth: `${pixelSize}px`,
        maxHeight: `${pixelSize}px`,
        printColorAdjust: "exact",
        WebkitPrintColorAdjust: "exact",
      }}
    />
  );
}

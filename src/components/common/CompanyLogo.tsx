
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

const DEFAULT_LOGO = "/images/company/aga-logo.png";

const SIZE_MAP = {
  xs: 24,
  sm: 32,
  md: 44,
  lg: 52,
  xl: 64,
  "2xl": 80,
};

// Shared browser-side request; avoids duplicate API requests.
let logoFetchPromise: Promise<string | null> | null = null;

export function dispatchCompanyLogoUpdate(newLogoUrl: string) {
  if (typeof window === "undefined") return;

  try {
    localStorage.setItem("aga_company_logo", newLogoUrl);
  } catch {
    // LocalStorage unavailable
  }

  window.dispatchEvent(
    new CustomEvent("company-logo-updated", {
      detail: { logoUrl: newLogoUrl },
    })
  );

  dispatchCompanySettingsUpdate({ logoUrl: newLogoUrl });
}

async function fetchCompanyLogo(): Promise<string | null> {
  if (!logoFetchPromise) {
    logoFetchPromise = fetch("/api/company/logo", {
      cache: "no-store",
    })
      .then(async (res) => {
        if (!res.ok) return null;

        const data = await res.json();
        return typeof data?.logoUrl === "string" && data.logoUrl.trim()
          ? data.logoUrl
          : null;
      })
      .catch(() => null);
  }

  return logoFetchPromise;
}

export function CompanyLogo({
  size = "md",
  className = "",
  alt = "AGA Construction ERP",
  variant = "circular",
  showRing = false,
  src,
}: CompanyLogoProps) {
  // IMPORTANT:
  // Always use the same initial value on server and client.
  const [currentSrc, setCurrentSrc] = useState<string>(
    src || DEFAULT_LOGO
  );

  const [hasError, setHasError] = useState(false);
  const [fallbackAttempted, setFallbackAttempted] = useState(false);

  const pixelSize =
    typeof size === "number" ? size : SIZE_MAP[size] || 48;

  // Synchronize explicitly supplied logo URL.
  useEffect(() => {
    if (src) {
      setCurrentSrc(src);
      setHasError(false);
      setFallbackAttempted(false);
    }
  }, [src]);

  // Load saved logo only after hydration.
  useEffect(() => {
    if (src) return;

    let cancelled = false;

    async function loadLogo() {
      // Read browser storage after hydration.
      try {
        const stored = localStorage.getItem("aga_company_logo");

        if (!cancelled && stored) {
          setCurrentSrc(stored);
          setHasError(false);
          setFallbackAttempted(false);
        }
      } catch {
        // Continue with API request.
      }

      // Get the latest company logo from the server.
      const logoUrl = await fetchCompanyLogo();

      if (!cancelled && logoUrl) {
        setCurrentSrc(logoUrl);
        setHasError(false);
        setFallbackAttempted(false);

        try {
          localStorage.setItem("aga_company_logo", logoUrl);
        } catch {
          // Ignore storage errors.
        }
      }
    }

    loadLogo();

    return () => {
      cancelled = true;
    };
  }, [src]);

  // Listen for administrator logo updates.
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

    window.addEventListener("company-logo-updated", handleUpdate);

    return () => {
      window.removeEventListener("company-logo-updated", handleUpdate);
    };
  }, []);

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
    if (!fallbackAttempted && currentSrc !== DEFAULT_LOGO) {
      setFallbackAttempted(true);
      setCurrentSrc(DEFAULT_LOGO);
    } else {
      setHasError(true);
    }
  }

  // Final fallback if both company and default images fail.
  if (hasError) {
    return (
      <div
        className={`bg-slate-900 text-amber-400 font-black flex flex-col items-center justify-center shadow-inner select-none print:bg-white print:text-slate-950 print:border print:border-black ${variantStyle} ${ringStyle} ${className}`}
        style={{
          width: pixelSize,
          height: pixelSize,
          fontSize: Math.max(9, pixelSize * 0.32),
        }}
        title={alt}
      >
        <span className="leading-tight font-black tracking-wider text-amber-400">
          AGA
        </span>

        {pixelSize >= 48 && (
          <span className="text-[8px] uppercase tracking-tighter opacity-90 font-bold text-white">
            ERP
          </span>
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

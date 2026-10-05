"use client";

import React, { useState } from "react";

export interface CompanyLogoProps {
  size?: "xs" | "sm" | "md" | "lg" | "xl" | "2xl" | number;
  className?: string;
  alt?: string;
  variant?: "circular" | "rounded" | "plain";
  showRing?: boolean;
}

const SIZE_MAP = {
  xs: 24,
  sm: 32,
  md: 44,
  lg: 52,
  xl: 64,
  "2xl": 80,
};

export function CompanyLogo({
  size = "md",
  className = "",
  alt = "TNT Construction & Trading",
  variant = "circular",
  showRing = false,
}: CompanyLogoProps) {
  const [hasError, setHasError] = useState(false);
  const pixelSize = typeof size === "number" ? size : SIZE_MAP[size] || 48;

  const ringStyle = showRing
    ? "ring-2 ring-blue-900/20 dark:ring-blue-400/30 shadow-xs"
    : "";

  const variantStyle =
    variant === "circular"
      ? "rounded-full"
      : variant === "rounded"
      ? "rounded-xl"
      : "";

  if (hasError) {
    return (
      <div
        className={`bg-blue-950 text-amber-300 font-black flex items-center justify-center shadow-inner select-none ${variantStyle} ${ringStyle} ${className}`}
        style={{ width: pixelSize, height: pixelSize, fontSize: Math.max(10, pixelSize * 0.32) }}
        title={alt}
      >
        TNT
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/images/company/tnt-logo.png"
      alt={alt}
      width={pixelSize}
      height={pixelSize}
      onError={() => setHasError(true)}
      className={`object-contain bg-white shrink-0 select-none ${variantStyle} ${ringStyle} ${className}`}
      style={{
        width: `${pixelSize}px`,
        height: `${pixelSize}px`,
        maxWidth: `${pixelSize}px`,
        maxHeight: `${pixelSize}px`,
      }}
    />
  );
}

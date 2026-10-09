"use client";

import React from "react";

export type StatusType =
  | "On Track"
  | "At Risk"
  | "Delayed"
  | "Completed"
  | "Pending"
  | "Approved"
  | "Received"
  | "In Stock"
  | "Low Stock"
  | "Out of Stock"
  | "Overdue"
  | "Paid"
  | "Active"
  | "On Leave"
  | "Terminated"
  | "In Use"
  | "Maintenance"
  | "Available"
  | string;

interface StatusBadgeProps {
  status: StatusType;
  className?: string;
  showDot?: boolean;
}

export function StatusBadge({ status, className = "", showDot = true }: StatusBadgeProps) {
  const normalized = (status || "").trim();

  // Color mapping matching the professional design system
  // Green / Emerald
  const isGreen = [
    "on track",
    "completed",
    "approved",
    "in stock",
    "paid",
    "active",
    "in use",
    "delivered",
    "passed",
  ].includes(normalized.toLowerCase());

  // Amber / Warning
  const isAmber = [
    "at risk",
    "low stock",
    "maintenance",
    "under review",
    "in progress",
  ].includes(normalized.toLowerCase());

  // Orange / Pending
  const isOrange = [
    "pending",
    "pending approval",
    "waiting",
    "submitted",
  ].includes(normalized.toLowerCase());

  // Red / Danger
  const isRed = [
    "delayed",
    "out of stock",
    "overdue",
    "terminated",
    "rejected",
    "failed",
    "critical",
  ].includes(normalized.toLowerCase());

  // Blue / Info
  const isBlue = [
    "on leave",
    "scheduled",
    "open",
    "new",
  ].includes(normalized.toLowerCase());

  // Purple / Available
  const isPurple = [
    "received",
    "available",
    "draft",
  ].includes(normalized.toLowerCase());

  let styleClasses = "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700";
  let dotColor = "bg-slate-400";

  if (isGreen) {
    styleClasses = "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800/60";
    dotColor = "bg-emerald-500";
  } else if (isAmber) {
    styleClasses = "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800/60";
    dotColor = "bg-amber-500";
  } else if (isOrange) {
    styleClasses = "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/40 dark:text-orange-400 dark:border-orange-800/60";
    dotColor = "bg-orange-500";
  } else if (isRed) {
    styleClasses = "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800/60";
    dotColor = "bg-rose-500";
  } else if (isBlue) {
    styleClasses = "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-800/60";
    dotColor = "bg-blue-500";
  } else if (isPurple) {
    styleClasses = "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-400 dark:border-purple-800/60";
    dotColor = "bg-purple-500";
  }

  // Format label for display
  const displayLabel = normalized.charAt(0).toUpperCase() + normalized.slice(1);

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${styleClasses} ${className}`}
    >
      {showDot && <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColor}`} />}
      <span className="whitespace-nowrap">{displayLabel}</span>
    </span>
  );
}

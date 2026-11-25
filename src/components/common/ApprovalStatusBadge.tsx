"use client";

import React, { useState } from "react";
import { Clock, CheckCircle2, AlertCircle, RotateCcw, GitBranch, ArrowUpRight } from "lucide-react";
import { ApprovalStatusModal } from "./ApprovalStatusModal";

export interface ApprovalStatusBadgeProps {
  entityType: string;
  entityId: string;
  entityTitle?: string;
  currentStatus: string;
  amount?: number | null;
  className?: string;
  children?: React.ReactNode;
  showIcon?: boolean;
  size?: "xs" | "sm" | "md";
  interactive?: boolean;
}

export function ApprovalStatusBadge({
  entityType,
  entityId,
  entityTitle,
  currentStatus,
  amount,
  className = "",
  children,
  showIcon = true,
  size = "xs",
  interactive = true,
}: ApprovalStatusBadgeProps) {
  const [isOpen, setIsOpen] = useState(false);

  function handleClick(e: React.MouseEvent) {
    if (!interactive) return;
    e.preventDefault();
    e.stopPropagation();
    setIsOpen(true);
  }

  const normalized = (currentStatus || "PENDING").toUpperCase();

  const isApproved =
    normalized === "APPROVED" ||
    normalized === "PAID" ||
    normalized === "DISBURSED" ||
    normalized === "RESOLVED" ||
    normalized === "RECEIVED";

  const isPending =
    normalized === "PENDING" ||
    normalized === "PENDING_PM" ||
    normalized === "PENDING_FINANCE" ||
    normalized === "PENDING_APPROVAL" ||
    normalized === "PENDING_STORE" ||
    normalized === "REVIEWED" ||
    normalized === "AUDITED" ||
    normalized === "DRAFT" ||
    normalized === "RFQ";

  const isReturned =
    normalized === "RETURNED" ||
    normalized === "REVISION_REQUESTED";

  const isRejected =
    normalized === "REJECTED" ||
    normalized === "CANCELLED";

  const badgeColor = isApproved
    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800 hover:bg-emerald-200"
    : isPending
    ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-300 dark:border-amber-800 hover:bg-amber-200"
    : isReturned
    ? "bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300 border-orange-300 dark:border-orange-800 hover:bg-orange-200"
    : isRejected
    ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border-rose-300 dark:border-rose-800 hover:bg-rose-200"
    : "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border-blue-300 dark:border-blue-800 hover:bg-blue-200";

  const paddingClass =
    size === "xs"
      ? "px-2 py-0.5 text-[10px]"
      : size === "sm"
      ? "px-2.5 py-1 text-xs"
      : "px-3 py-1.5 text-sm";

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        title="Click to view approval steps & history"
        className={`inline-flex items-center gap-1 font-bold rounded border transition-all select-none ${
          interactive ? "cursor-pointer active:scale-95" : "cursor-default"
        } ${children ? "" : `${badgeColor} ${paddingClass}`} ${className}`}
      >
        {children ? (
          children
        ) : (
          <>
            {showIcon && (
              <>
                {isApproved && <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />}
                {isPending && <Clock className="w-3 h-3 text-amber-600 dark:text-amber-400 animate-pulse" />}
                {isReturned && <RotateCcw className="w-3 h-3 text-orange-600 dark:text-orange-400" />}
                {isRejected && <AlertCircle className="w-3 h-3 text-rose-600 dark:text-rose-400" />}
              </>
            )}
            <span>{currentStatus}</span>
          </>
        )}
      </button>

      {isOpen && (
        <ApprovalStatusModal
          isOpen={isOpen}
          onClose={() => setIsOpen(false)}
          entityType={entityType}
          entityId={entityId}
          entityTitle={entityTitle}
          currentStatus={currentStatus}
          amount={amount}
        />
      )}
    </>
  );
}

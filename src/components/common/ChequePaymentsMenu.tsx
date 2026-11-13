"use client";

import React, { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Printer,
  ChevronDown,
  Layers,
  ChevronRight,
  Maximize2,
  Minimize2,
} from "lucide-react";

export interface ChequePaymentsMenuProps {
  onAction: (actionKey: string) => void;
  className?: string;
  variant?: "button" | "menu-bar" | "docked" | "header-bar";
  defaultOpen?: boolean;
}

export const ChequePaymentsMenu: React.FC<ChequePaymentsMenuProps> = ({
  onAction,
  className = "",
  variant = "button",
  defaultOpen = false,
}) => {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [activeMainMenu, setActiveMainMenu] = useState<string | null>("CHEQUE_PAYMENTS");
  const [activeSubItem, setActiveSubItem] = useState<string | null>("VOID_BLANK");
  const [docked, setDocked] = useState(variant === "docked");

  const menuRef = useRef<HTMLDivElement>(null);
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Close when clicking outside in dropdown mode
  useEffect(() => {
    if (docked) return;
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [docked]);

  // Clean timeout on unmount
  useEffect(() => {
    return () => {
      if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    };
  }, []);

  // Keyboard navigation support
  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  // Left column menu structure replicating desktop ERP screenshot
  const leftMenuItems = [
    { key: "LPO_RECEIPT", label: "LPO Receipt", route: "/procurement/orders", dividerBelow: true },
    { key: "PAYMENT_REQUEST", label: "Payment Request", route: "/finance/payables" },
    { key: "PETTY_CASH_REQUEST", label: "Petty Cash Request", route: "/finance/petty-cash" },
    { key: "CASH_PAYMENT_ENTRY", label: "Cash Payment Entry", route: "/finance/ledger/new?type=CASH_PAYMENT", dividerBelow: true },
    { key: "CHEQUE_PAYMENTS", label: "Cheque Payments", hasSubmenu: true },
    { key: "BANK_TRANSFER_PAYMENT", label: "Bank Transfer Payment", route: "/finance/ledger/new?type=BANK_TRANSFER" },
    { key: "TRUST_RECEIPT", label: "Trust Receipt (TR)", hasSubmenu: true },
    { key: "LETTER_OF_CREDIT", label: "Letter of Credit (LC)", hasSubmenu: true, dividerBelow: true },
    { key: "BANK_RECONCILIATION", label: "Bank Reconciliation", route: "/finance/reconciliation" },
    { key: "FUND_TRANSFER", label: "Fund Transfer", route: "/finance/ledger/new?type=FUND_TRANSFER", dividerBelow: true },
    { key: "MANAGE_COLLATERALS", label: "Manage Collaterals", route: "/contracts/guarantees" },
    { key: "LOAN_ENTRY", label: "Loan Entry", route: "/hr/loans", dividerBelow: true },
    { key: "BANK_CHARGES", label: "Bank Charges", route: "/finance/ledger/new?type=BANK_CHARGES" },
  ];

  // Right column: Cheque Payments Submenu matching screenshot
  const chequeSubmenuItems = [
    { key: "PAYMENT_ENTRY", label: "Cheque Payment Entry", dividerBelow: true },
    { key: "NEW_CHEQUEBOOK", label: "New/Edit Chequebooks" },
    { key: "REGISTER_CHEQUES", label: "Register Chequebook Cheques", dividerBelow: true },
    { key: "VOID_BLANK", label: "Void Blank Cheque", dividerBelow: true },
    { key: "CLEARANCE", label: "Issued Cheque Clearance" },
    { key: "BOUNCE", label: "Issued Cheque Bounce" },
    { key: "CANCELLATION", label: "Issued Cheque Cancellation", dividerBelow: true },
    { key: "ISSUE_SECURITY", label: "Issue Security Cheque", dividerBelow: true },
    { key: "PRINT_CHEQUE", label: "Print Cheque" },
    { key: "MULTIPLE_PRINT", label: "Multiple Print Cheque" },
  ];

  // Trust Receipt Submenu
  const trSubmenuItems = [
    { key: "NEW_TR", label: "New TR Application", route: "/procurement/orders" },
    { key: "SETTLE_TR", label: "TR Settlement Entry", route: "/finance/payables", dividerBelow: true },
    { key: "TR_REGISTER", label: "Outstanding TR Register", route: "/finance/ledger" },
  ];

  // Letter of Credit Submenu
  const lcSubmenuItems = [
    { key: "NEW_LC", label: "New LC Application", route: "/procurement/orders" },
    { key: "AMEND_LC", label: "LC Amendment", route: "/contracts/guarantees" },
    { key: "SETTLE_LC", label: "LC Settlement / Retirement", route: "/finance/payables", dividerBelow: true },
    { key: "LC_REGISTER", label: "LC Margin Register", route: "/contracts/guarantees" },
  ];

  const handleMenuHover = (key: string, hasSubmenu?: boolean) => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
    }
    if (hasSubmenu) {
      setActiveMainMenu(key);
      if (key === "CHEQUE_PAYMENTS") {
        setActiveSubItem("VOID_BLANK");
      } else {
        setActiveSubItem(null);
      }
    } else {
      // Small debounce when moving across non-submenu items
      hoverTimeoutRef.current = setTimeout(() => {
        setActiveMainMenu(null);
        setActiveSubItem(null);
      }, 250);
    }
  };

  const handleLeftItemClick = (item: typeof leftMenuItems[0]) => {
    if (item.hasSubmenu) {
      setActiveMainMenu(item.key);
      return;
    }
    if (item.route) {
      router.push(item.route);
      if (!docked) setIsOpen(false);
    }
  };

  const handleSubItemClick = (item: { key: string; label: string; route?: string }) => {
    if (item.route) {
      router.push(item.route);
      if (!docked) setIsOpen(false);
      return;
    }
    onAction(item.key);
    if (!docked) setIsOpen(false);
  };

  return (
    <div className={`relative inline-block text-left ${className}`} ref={menuRef}>
      {/* Trigger Button styled like Classic Desktop ERP Ribbon */}
      {!docked && (
        <button
          type="button"
          onClick={() => {
            setIsOpen(!isOpen);
            if (!isOpen) {
              setActiveMainMenu("CHEQUE_PAYMENTS");
              setActiveSubItem("VOID_BLANK");
            }
          }}
          className={`px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-xs flex items-center gap-2 border ${
            isOpen
              ? "bg-blue-600 text-white border-blue-700 shadow-md ring-2 ring-blue-400/30"
              : "bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700"
          }`}
          title="Open Banking & Cheque Payments ERP Menu"
        >
          <Printer className="w-4 h-4 text-blue-500" />
          <span>Cheque Payments</span>
          <ChevronRight className="w-3.5 h-3.5 opacity-70" />
          <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
        </button>
      )}

      {/* Cascading 2-Level Desktop Menu */}
      {(isOpen || docked) && (
        <div
          className={`${
            docked
              ? "relative block shadow-lg"
              : "absolute left-0 mt-1.5 shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-75"
          } font-sans select-none`}
          style={{ minWidth: "480px" }}
        >
          {/* Header Bar for Docked mode */}
          {docked && (
            <div className="bg-slate-100 dark:bg-slate-800 px-3 py-1.5 border border-b-0 border-[#bfbfbf] dark:border-slate-700 flex items-center justify-between text-[11px] font-bold text-slate-700 dark:text-slate-200">
              <span className="flex items-center gap-1.5">
                <Printer className="w-3.5 h-3.5 text-blue-600" />
                <span>Banking & Cheque Payments System Menu</span>
              </span>
              <button
                type="button"
                onClick={() => setDocked(false)}
                className="text-slate-400 hover:text-slate-600 p-0.5 rounded"
                title="Undock / Switch to dropdown"
              >
                <Minimize2 className="w-3 h-3" />
              </button>
            </div>
          )}

          {/* Main 2-Column Cascading Desktop Menu Panel */}
          <div className="flex bg-white dark:bg-slate-900 border border-[#b8b8b8] dark:border-slate-700 shadow-xl rounded-none">
            {/* LEFT COLUMN: Main Banking & Payments Menu */}
            <div
              className="w-56 bg-white dark:bg-slate-900 border-r border-[#d4d4d4] dark:border-slate-800 py-1"
              onMouseLeave={() => {
                // Keep active submenu open for seamless user interaction
              }}
            >
              {leftMenuItems.map((item) => {
                const isSelected = activeMainMenu === item.key;
                return (
                  <React.Fragment key={item.key}>
                    <div
                      role="menuitem"
                      tabIndex={0}
                      onClick={() => handleLeftItemClick(item)}
                      onMouseEnter={() => handleMenuHover(item.key, item.hasSubmenu)}
                      className={`mx-1 px-3 py-1 text-[12px] leading-snug cursor-pointer transition-none flex items-center justify-between ${
                        isSelected
                          ? "bg-[#e5f1fb] dark:bg-blue-950/70 text-black dark:text-blue-100 border border-[#70b0ec] dark:border-blue-500 rounded-[2px]"
                          : "text-[#1f2937] dark:text-slate-200 border border-transparent hover:bg-[#e5f1fb] dark:hover:bg-blue-950/40 hover:border-[#70b0ec]/70 dark:hover:border-blue-500/70 hover:text-black dark:hover:text-white rounded-[2px]"
                      }`}
                    >
                      <span className="truncate">{item.label}</span>
                      {item.hasSubmenu && (
                        <span className="text-[9px] text-[#4b5563] dark:text-slate-400 ml-2 font-mono">
                          ▶
                        </span>
                      )}
                    </div>
                    {item.dividerBelow && (
                      <div className="my-1 border-t border-[#e2e2e2] dark:border-slate-800 mx-1" />
                    )}
                  </React.Fragment>
                );
              })}
            </div>

            {/* RIGHT COLUMN: Cascading Flyout Submenu */}
            <div className="w-64 bg-white dark:bg-slate-900 py-1">
              {/* CHEQUE PAYMENTS SUBMENU (Matches user screenshot exactly) */}
              {activeMainMenu === "CHEQUE_PAYMENTS" && (
                <div>
                  {chequeSubmenuItems.map((sub) => {
                    const isSubSelected = activeSubItem === sub.key;
                    return (
                      <React.Fragment key={sub.key}>
                        <div
                          role="menuitem"
                          tabIndex={0}
                          onClick={() => handleSubItemClick(sub)}
                          onMouseEnter={() => setActiveSubItem(sub.key)}
                          className={`mx-1 px-3 py-1 text-[12px] leading-snug cursor-pointer transition-none flex items-center justify-between ${
                            isSubSelected
                              ? "bg-[#e5f1fb] dark:bg-blue-950/70 text-black dark:text-blue-100 border border-[#70b0ec] dark:border-blue-500 rounded-[2px]"
                              : "text-[#1f2937] dark:text-slate-200 border border-transparent hover:bg-[#e5f1fb] dark:hover:bg-blue-950/40 hover:border-[#70b0ec]/70 dark:hover:border-blue-500/70 hover:text-black dark:hover:text-white rounded-[2px]"
                          }`}
                        >
                          <span className="truncate">{sub.label}</span>
                        </div>
                        {sub.dividerBelow && (
                          <div className="my-1 border-t border-[#e2e2e2] dark:border-slate-800 mx-1" />
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>
              )}

              {/* TRUST RECEIPT (TR) SUBMENU */}
              {activeMainMenu === "TRUST_RECEIPT" && (
                <div>
                  {trSubmenuItems.map((sub) => {
                    const isSubSelected = activeSubItem === sub.key;
                    return (
                      <React.Fragment key={sub.key}>
                        <div
                          role="menuitem"
                          tabIndex={0}
                          onClick={() => handleSubItemClick(sub)}
                          onMouseEnter={() => setActiveSubItem(sub.key)}
                          className={`mx-1 px-3 py-1 text-[12px] leading-snug cursor-pointer transition-none flex items-center justify-between ${
                            isSubSelected
                              ? "bg-[#e5f1fb] dark:bg-blue-950/70 text-black dark:text-blue-100 border border-[#70b0ec] dark:border-blue-500 rounded-[2px]"
                              : "text-[#1f2937] dark:text-slate-200 border border-transparent hover:bg-[#e5f1fb] dark:hover:bg-blue-950/40 hover:border-[#70b0ec]/70 dark:hover:border-blue-500/70 hover:text-black dark:hover:text-white rounded-[2px]"
                          }`}
                        >
                          <span className="truncate">{sub.label}</span>
                        </div>
                        {sub.dividerBelow && (
                          <div className="my-1 border-t border-[#e2e2e2] dark:border-slate-800 mx-1" />
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>
              )}

              {/* LETTER OF CREDIT (LC) SUBMENU */}
              {activeMainMenu === "LETTER_OF_CREDIT" && (
                <div>
                  {lcSubmenuItems.map((sub) => {
                    const isSubSelected = activeSubItem === sub.key;
                    return (
                      <React.Fragment key={sub.key}>
                        <div
                          role="menuitem"
                          tabIndex={0}
                          onClick={() => handleSubItemClick(sub)}
                          onMouseEnter={() => setActiveSubItem(sub.key)}
                          className={`mx-1 px-3 py-1 text-[12px] leading-snug cursor-pointer transition-none flex items-center justify-between ${
                            isSubSelected
                              ? "bg-[#e5f1fb] dark:bg-blue-950/70 text-black dark:text-blue-100 border border-[#70b0ec] dark:border-blue-500 rounded-[2px]"
                              : "text-[#1f2937] dark:text-slate-200 border border-transparent hover:bg-[#e5f1fb] dark:hover:bg-blue-950/40 hover:border-[#70b0ec]/70 dark:hover:border-blue-500/70 hover:text-black dark:hover:text-white rounded-[2px]"
                          }`}
                        >
                          <span className="truncate">{sub.label}</span>
                        </div>
                        {sub.dividerBelow && (
                          <div className="my-1 border-t border-[#e2e2e2] dark:border-slate-800 mx-1" />
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>
              )}

              {/* Default placeholder if empty */}
              {!activeMainMenu && (
                <div className="p-4 text-center text-xs text-slate-400 italic">
                  Hover an item with ▶ to open submenu
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

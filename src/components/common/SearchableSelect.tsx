"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import { Search, ChevronDown, Check, X, Plus } from "lucide-react";

export interface SelectOption {
  value: string;
  label: string;
  subLabel?: string;
  badge?: string;
  badgeColor?: "blue" | "emerald" | "amber" | "purple" | "red" | "slate";
  data?: any;
}

interface SearchableSelectProps {
  options: SelectOption[];
  value: string;
  onChange: (value: string, selectedOption?: SelectOption) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  name?: string;
  required?: boolean;
  allowCustom?: boolean;
  clearable?: boolean;
  disabled?: boolean;
  size?: "sm" | "md";
  className?: string;
  buttonClassName?: string;
}

export function SearchableSelect({
  options,
  value,
  onChange,
  placeholder = "Select or search...",
  searchPlaceholder = "Type to search...",
  name,
  required = false,
  allowCustom = true,
  clearable = true,
  disabled = false,
  size = "md",
  className = "",
  buttonClassName = "",
}: SearchableSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Close when clicked outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Auto-focus search input when opening
  useEffect(() => {
    if (isOpen) {
      setSearchQuery("");
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    }
  }, [isOpen]);

  // Selected Option Object
  const selectedOption = useMemo(() => {
    return options.find((opt) => opt.value === value) || null;
  }, [options, value]);

  // Filtered Options
  const filteredOptions = useMemo(() => {
    if (!searchQuery.trim()) return options;
    const q = searchQuery.toLowerCase().trim();
    return options.filter((opt) => {
      const matchLabel = opt.label.toLowerCase().includes(q);
      const matchSub = opt.subLabel ? opt.subLabel.toLowerCase().includes(q) : false;
      const matchBadge = opt.badge ? opt.badge.toLowerCase().includes(q) : false;
      const matchValue = opt.value.toLowerCase().includes(q);
      return matchLabel || matchSub || matchBadge || matchValue;
    });
  }, [options, searchQuery]);

  const handleSelect = (option: SelectOption) => {
    onChange(option.value, option);
    setIsOpen(false);
  };

  const handleCustomSelect = () => {
    if (!searchQuery.trim()) return;
    const customValue = searchQuery.trim();
    const customOption: SelectOption = {
      value: customValue,
      label: customValue,
      badge: "Custom Entry",
      badgeColor: "amber",
    };
    onChange(customValue, customOption);
    setIsOpen(false);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange("", undefined);
  };

  const getBadgeStyle = (color?: string) => {
    switch (color) {
      case "emerald":
        return "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800";
      case "amber":
        return "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800";
      case "purple":
        return "bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800";
      case "red":
        return "bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800";
      case "slate":
        return "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700";
      case "blue":
      default:
        return "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800";
    }
  };

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      {/* Form value & native required guard */}
      {name && <input type="hidden" name={name} value={value} />}
      {required && (
        <input
          type="text"
          tabIndex={-1}
          aria-hidden="true"
          required
          value={value}
          onChange={() => {}}
          className="sr-only"
        />
      )}

      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full text-left ${
          size === "sm" ? "px-2.5 py-1.5 text-xs" : "px-3 py-2 text-sm"
        } bg-white dark:bg-slate-800 border rounded-lg flex items-center justify-between gap-2 transition-colors ${
          isOpen
            ? "border-blue-500 ring-2 ring-blue-500/20"
            : "border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600"
        } ${disabled ? "opacity-50 cursor-not-allowed bg-slate-50 dark:bg-slate-900" : ""} ${buttonClassName}`}
      >
        <div className="flex-1 min-w-0 flex items-center gap-2 truncate">
          {selectedOption ? (
            <>
              <span className="font-semibold text-slate-900 dark:text-white truncate">
                {selectedOption.label}
              </span>
              {selectedOption.subLabel && (
                <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  ({selectedOption.subLabel})
                </span>
              )}
              {selectedOption.badge && (
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.5 rounded border shrink-0 ${getBadgeStyle(
                    selectedOption.badgeColor
                  )}`}
                >
                  {selectedOption.badge}
                </span>
              )}
            </>
          ) : value ? (
            <span className="font-semibold text-slate-900 dark:text-white truncate">
              {value}
              <span className="ml-2 text-[10px] font-mono px-1.5 py-0.5 rounded border bg-amber-50 text-amber-800 border-amber-300">
                Custom
              </span>
            </span>
          ) : (
            <span className="text-slate-400 dark:text-slate-500 truncate">{placeholder}</span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0 text-slate-400">
          {value && clearable && !disabled && (
            <span
              role="button"
              tabIndex={0}
              onClick={handleClear}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleClear(e as any);
                }
              }}
              className="p-1 hover:text-red-500 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-md transition cursor-pointer"
              title="Clear selection"
            >
              <X className="w-3.5 h-3.5" />
            </span>
          )}
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-200 ${isOpen ? "rotate-180 text-blue-500" : ""}`}
          />
        </div>
      </button>

      {/* Dropdown Popover */}
      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-1.5 z-50 min-w-[240px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-100">
          {/* Search Header */}
          <div className="p-2 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                ref={inputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    setIsOpen(false);
                  } else if (e.key === "Enter") {
                    e.preventDefault();
                    if (filteredOptions.length > 0) {
                      handleSelect(filteredOptions[0]);
                    } else if (allowCustom && searchQuery.trim()) {
                      handleCustomSelect();
                    }
                  }
                }}
                placeholder={searchPlaceholder}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div className="flex justify-between items-center px-1 pt-1.5 text-[10px] text-slate-500">
              <span>
                {filteredOptions.length} of {options.length} matches
              </span>
              {allowCustom && searchQuery.trim() && (
                <span className="text-blue-600 dark:text-blue-400 font-medium">
                  Press enter or click custom
                </span>
              )}
            </div>
          </div>

          {/* Options List */}
          <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60 p-1">
            {/* Custom Entry Option if user typed something not matching or custom */}
            {allowCustom &&
              searchQuery.trim() &&
              !options.some(
                (o) => o.value.toLowerCase() === searchQuery.trim().toLowerCase()
              ) && (
                <button
                  type="button"
                  onClick={handleCustomSelect}
                  className="w-full px-3 py-2 text-left rounded-lg text-xs hover:bg-amber-50 dark:hover:bg-amber-950/30 flex items-center justify-between text-amber-700 dark:text-amber-300 font-medium transition"
                >
                  <span className="flex items-center gap-1.5 truncate">
                    <Plus className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Use Custom: <strong>&quot;{searchQuery.trim()}&quot;</strong>
                    </span>
                  </span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded border border-amber-300 dark:border-amber-800 bg-amber-100/50 dark:bg-amber-900/30">
                    Direct Text
                  </span>
                </button>
              )}

            {filteredOptions.length > 0 ? (
              filteredOptions.map((option) => {
                const isSelected = option.value === value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => handleSelect(option)}
                    className={`w-full px-3 py-2 text-left rounded-lg text-xs flex items-center justify-between gap-2 transition ${
                      isSelected
                        ? "bg-blue-50 dark:bg-blue-950/50 text-blue-900 dark:text-blue-100 font-semibold"
                        : "hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 truncate">
                        <span className="truncate">{option.label}</span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />}
                      </div>
                      {option.subLabel && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {option.subLabel}
                        </div>
                      )}
                    </div>

                    {option.badge && (
                      <span
                        className={`text-[10px] font-mono px-1.5 py-0.5 rounded border shrink-0 ${getBadgeStyle(
                          option.badgeColor
                        )}`}
                      >
                        {option.badge}
                      </span>
                    )}
                  </button>
                );
              })
            ) : !allowCustom || !searchQuery.trim() ? (
              <div className="py-6 text-center text-xs text-slate-400">
                No matching options found.
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
